import React, { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  Plus,
  Flame,
  Check,
  Trash2,
  Calendar as CalendarIcon,
  Award,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';

type HabitCategory = 'Academic' | 'Wellness' | 'Lab Skills';
type HabitFrequency = 'daily' | 'weekdays' | 'weekly';

export const HabitTrackerView: React.FC = () => {
  const habits = useLiveQuery(() => db.habits.toArray(), []) || [];
  const habitLogSummary = useLiveQuery(async () => {
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const nextMonthStart = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-01`;
    const [logs, total] = await Promise.all([
      db.habitLogs.where('date').between(monthStart, nextMonthStart, true, false).toArray(),
      db.habitLogs.count(),
    ]);
    return { logs, total };
  }, []) || { logs: [], total: 0 };
  const habitLogs = habitLogSummary.logs;

  const [activeCategory, setActiveCategory] = useState<'All' | HabitCategory>(
    'All'
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Academic');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetDays, setTargetDays] = useState<number>(7);

  const todayStr = new Date().toISOString().split('T')[0];

  // O(1) completion lookups and per-date counts for existing habits.
  const { completedSet, completedCountByDate } = useMemo(() => {
    const set = new Set<string>();
    const counts = new Map<string, number>();
    const countedKeys = new Set<string>();
    const habitIds = new Set(
      habits
        .map((habit: any) => habit.id)
        .filter((habitId: unknown): habitId is number => typeof habitId === 'number')
    );
    habitLogs.forEach((log: any) => {
      if (log.completed !== false) {
        const key = `${log.habitId}-${log.date}`;
        set.add(key);
        if (habitIds.has(log.habitId) && !countedKeys.has(key)) {
          countedKeys.add(key);
          counts.set(log.date, (counts.get(log.date) || 0) + 1);
        }
      }
    });
    return { completedSet: set, completedCountByDate: counts };
  }, [habitLogs, habits]);

  const filteredHabits = useMemo(() => {
    if (activeCategory === 'All') return habits;
    return habits.filter((h: any) => h.category === activeCategory);
  }, [habits, activeCategory]);

  // Metrics
  const completedOnSelectedDate =
    completedCountByDate.get(selectedDate) || 0;

  const dailyPct =
    habits.length > 0
      ? Math.round((completedOnSelectedDate / habits.length) * 100)
      : 0;

  const { longestStreak, activeStreak } = useMemo(() => {
    let longest = 0;
    let active = 0;
    habits.forEach((habit: any) => {
      longest = Math.max(
        longest,
        Number(habit.bestStreak) || Number(habit.currentStreak) || 0
      );
      active = Math.max(active, Number(habit.currentStreak) || 0);
    });
    return { longestStreak: longest, activeStreak: active };
  }, [habits]);

  // Toggle Habit Check-in for Selected Date
  const handleToggleHabit = async (habit: any) => {
    const key = `${habit.id}-${selectedDate}`;
    const alreadyDone = completedSet.has(key);

    if (alreadyDone) {
      const existing = await db.habitLogs
        .where('[habitId+date]')
        .equals([habit.id, selectedDate])
        .first();
      if (existing?.id) {
        await db.habitLogs.delete(existing.id);
      }
      const nextStreak = Math.max(0, (Number(habit.currentStreak) || 1) - 1);
      await db.habits.update(habit.id, { currentStreak: nextStreak });
    } else {
      await db.habitLogs.add({
        habitId: habit.id,
        date: selectedDate,
        completed: true,
      } as any);
      const nextStreak = (Number(habit.currentStreak) || 0) + 1;
      const nextBest = Math.max(nextStreak, Number(habit.bestStreak) || 0);
      await db.habits.update(habit.id, {
        currentStreak: nextStreak,
        bestStreak: nextBest,
      });
    }
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await db.habits.add({
      title: title.trim(),
      category,
      frequency,
      targetDays: Number(targetDays) || 7,
      currentStreak: 0,
      bestStreak: 0,
      createdAt: new Date().toISOString(),
    } as any);

    setTitle('');
    setIsModalOpen(false);
  };

  const handleDeleteHabit = async (id: number) => {
    await db.transaction('rw', db.habits, db.habitLogs, async () => {
      await db.habits.delete(id);
      await db.habitLogs.where('habitId').equals(id).delete();
    });
  };

  // Build Calendar Days for Current Month
  const calendarData = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = now.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const days: { day: number; dateStr: string; count: number }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(
        d
      ).padStart(2, '0')}`;
      const count = completedCountByDate.get(dateStr) || 0;
      days.push({ day: d, dateStr, count });
    }

    return { firstDayOfWeek, days, monthLabel };
  }, [completedCountByDate]);

  const getCategoryStyle = (cat: string) => {
    switch (cat) {
      case 'Academic':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25';
      case 'Lab Skills':
        return 'bg-purple-500/15 text-purple-300 border-purple-500/25';
      default:
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Habit Tracker
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Build consistent study, wellness, and lab routines synced to IndexedDB.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>{activeStreak}d Active Streak</span>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 hover:opacity-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Habit</span>
          </button>
        </div>
      </div>

      {/* 4 Compact Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Selected Day Progress</span>
            <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {dailyPct}%{' '}
            <span className="text-xs font-normal text-slate-500">
              ({completedOnSelectedDate}/{habits.length})
            </span>
          </p>
          <div className="w-full h-1.5 rounded-full bg-white/[0.06] mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-300"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Best Streak</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {longestStreak}{' '}
            <span className="text-xs font-normal text-amber-300">days</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">All-time personal record</p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Total Check-ins</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
            <p className="text-2xl font-bold text-white">{habitLogSummary.total}</p>
          <p className="text-[11px] text-emerald-400/80 mt-1">
            Stored locally on device
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Active Habits</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">{habits.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Across 3 categories</p>
        </div>
      </div>

      {/* Main 2-Column Layout: Habit Checklist (Left) + Consistency Calendar (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Category Tabs + Habit Cards */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e1525]/90 border border-white/[0.07]">
              {(['All', 'Academic', 'Wellness', 'Lab Skills'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      activeCategory === cat
                        ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <span className="text-xs text-slate-400">
              Logging for:{' '}
              <strong className="text-cyan-300">
                {selectedDate === todayStr ? 'Today' : selectedDate}
              </strong>
            </span>
          </div>

          {filteredHabits.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#0e1525]/60 border border-dashed border-white/[0.1] text-center space-y-2.5">
              <CheckCircle2 className="w-9 h-9 text-slate-500 mx-auto" />
              <h3 className="text-base font-semibold text-white">
                No habits in this category
              </h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Click &ldquo;+ New Habit&rdquo; to add routines like daily problem solving, circuit simulation practice, or mobility training.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredHabits.map((habit: any) => {
                const isDone = completedSet.has(`${habit.id}-${selectedDate}`);
                return (
                  <div
                    key={habit.id}
                    onClick={() => handleToggleHabit(habit)}
                    className={`cursor-pointer p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 select-none ${
                      isDone
                        ? 'bg-gradient-to-br from-cyan-500/15 to-indigo-500/10 border-cyan-400/40 shadow-[0_0_20px_rgba(34,211,238,0.08)]'
                        : 'bg-[#0e1525]/85 border-white/[0.07] hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                          isDone
                            ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/30'
                            : 'bg-white/[0.04] border border-white/[0.15] text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>

                      <div className="min-w-0">
                        <h3
                          className={`text-sm font-semibold truncate ${
                            isDone ? 'text-white' : 'text-slate-200'
                          }`}
                        >
                          {habit.title}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${getCategoryStyle(
                              habit.category
                            )}`}
                          >
                            {habit.category}
                          </span>
                          <span className="text-[11px] text-amber-300/90 inline-flex items-center gap-1">
                            <Flame className="w-3 h-3" />
                            {habit.currentStreak || 0}d
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteHabit(habit.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete Habit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Monthly Consistency Calendar */}
        <div className="lg:col-span-4 p-5 rounded-2xl bg-[#0e1525]/85 border border-white/[0.08] backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">Consistency</h2>
            </div>
            <span className="text-xs font-medium text-cyan-300">
              {calendarData.monthLabel}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendarData.firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9" />
            ))}

            {calendarData.days.map(({ day, dateStr, count }) => {
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const allDone = habits.length > 0 && count === habits.length;
              const partialDone = count > 0 && !allDone;

              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-9 rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all ${
                    isSelected
                      ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/25'
                      : allDone
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : partialDone
                      ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/20'
                      : isToday
                      ? 'bg-white/[0.08] text-white border border-white/20'
                      : 'text-slate-400 hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{day}</span>
                  {count > 0 && !isSelected && (
                    <span className="w-1 h-1 rounded-full bg-cyan-400 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              All Completed
            </span>
            <button
              onClick={() => setSelectedDate(todayStr)}
              className="text-cyan-400 hover:underline"
            >
              Jump to Today
            </button>
          </div>
        </div>
      </div>

      {/* New Habit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e1525] border border-white/[0.1] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New Habit</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddHabit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Habit Name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., 45m Circuit Analysis Practice"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as HabitCategory)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Wellness">Wellness</option>
                    <option value="Lab Skills">Lab Skills</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(e.target.value as HabitFrequency)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-xs"
                >
                  Save Habit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HabitTrackerView;
