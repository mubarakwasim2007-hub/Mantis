import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  Plus,
  Clock,
  Calendar,
  Play,
  Pause,
  CheckCircle2,
  Circle,
  Timer,
  Trash2,
  Search,
  BookOpen,
  Flame,
  Filter,
  X,
  RotateCcw,
} from 'lucide-react';

type TaskStatus = 'pending' | 'in_progress' | 'completed';
type TaskPriority = 'Priority 1' | 'Priority 2' | 'Notes' | 'Regular';
type TaskUrgency = 'high' | 'medium' | 'low';

export const StudyPlannerView: React.FC = () => {
  const subjects = useLiveQuery(() => db.subjects.toArray(), []) || [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];

  // Filter & Search States
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New Task Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [priority, setPriority] = useState<TaskPriority>('Priority 1');
  const [urgency, setUrgency] = useState<TaskUrgency>('high');
  const [dueDate, setDueDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(60);

  // Active Focus Timer State
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null);

  useEffect(() => {
    if (subjects.length > 0 && !subjectId) {
      setSubjectId(String(subjects[0].id ?? ''));
    }
  }, [subjects, subjectId]);

  useEffect(() => {
    if (!isTimerRunning) return;
    const refresh = () => {
      if (timerStartedAt !== null) {
        setSecondsElapsed(Math.max(0, Math.floor((Date.now() - timerStartedAt) / 1000)));
      }
    };
    refresh();
    const interval = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [isTimerRunning, timerStartedAt]);

  const subjectMap = useMemo(() => {
    const map: Record<string, string> = {};
    subjects.forEach((s: any) => {
      map[String(s.id)] = s.name || s.code || 'General';
    });
    return map;
  }, [subjects]);

  const taskMap = useMemo(() => {
    const map = new Map<number, any>();
    tasks.forEach((task: any) => {
      if (typeof task.id === 'number') map.set(task.id, task);
    });
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task: any) => {
      const matchesSubject =
        selectedSubject === 'all' ||
        String(task.subjectId) === String(selectedSubject);
      const matchesStatus =
        statusFilter === 'all' || task.status === statusFilter;
      const matchesSearch = task.title
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesSubject && matchesStatus && matchesSearch;
    });
  }, [tasks, selectedSubject, statusFilter, searchQuery]);

  // Summary Metrics
  const taskSummary = useMemo(() => {
    let completedTasks = 0;
    let inProgressTasks = 0;
    let totalPlannedMins = 0;
    let totalActualMins = 0;
    tasks.forEach((task: any) => {
      if (task.status === 'completed') completedTasks++;
      if (task.status === 'in_progress') inProgressTasks++;
      totalPlannedMins += Number(task.estimatedMinutes) || 0;
      totalActualMins += Number(task.actualMinutes) || 0;
    });
    return {
      totalTasks: tasks.length,
      completedTasks,
      inProgressTasks,
      totalPlannedMins,
      totalActualMins,
    };
  }, [tasks]);
  const {
    totalTasks,
    completedTasks,
    inProgressTasks,
    totalPlannedMins,
    totalActualMins,
  } = taskSummary;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await db.tasks.add({
      subjectId: subjectId ? Number(subjectId) || subjectId : undefined,
      title: title.trim(),
      status: 'pending',
      priority,
      urgency,
      dueDate,
      estimatedMinutes: Number(estimatedMinutes) || 30,
      actualMinutes: 0,
    } as any);

    setTitle('');
    setEstimatedMinutes(60);
    setIsModalOpen(false);
  };

  const cycleTaskStatus = async (task: any) => {
    const order: TaskStatus[] = ['pending', 'in_progress', 'completed'];
    const nextStatus = order[(order.indexOf(task.status) + 1) % order.length];
    await db.tasks.update(task.id, { status: nextStatus });
  };

  const handleDeleteTask = async (id: number) => {
    if (activeTaskId === id) {
      setIsTimerRunning(false);
      setActiveTaskId(null);
      setSecondsElapsed(0);
      setTimerStartedAt(null);
    }
    await db.tasks.delete(id);
  };

  const handleStartFocus = (taskId: number) => {
    if (activeTaskId === taskId) {
      if (isTimerRunning) {
        setSecondsElapsed(timerStartedAt === null ? secondsElapsed : Math.max(0, Math.floor((Date.now() - timerStartedAt) / 1000)));
        setIsTimerRunning(false);
        setTimerStartedAt(null);
      } else {
        setTimerStartedAt(Date.now() - secondsElapsed * 1000);
        setIsTimerRunning(true);
      }
    } else {
      setActiveTaskId(taskId);
      setSecondsElapsed(0);
      setTimerStartedAt(Date.now());
      setIsTimerRunning(true);
    }
  };

  const handleLogFocusSession = async () => {
    if (!activeTaskId) return;
    const minsLogged = Math.max(1, Math.round(secondsElapsed / 60));
    const targetTask: any = taskMap.get(activeTaskId);

    if (targetTask) {
      await db.tasks.update(activeTaskId, {
        actualMinutes: (Number(targetTask.actualMinutes) || 0) + minsLogged,
        status:
          targetTask.status === 'pending' ? 'in_progress' : targetTask.status,
      });

      await db.studySessions.add({
        subjectId: targetTask.subjectId,
        courseCode: subjectMap[String(targetTask.subjectId)] || 'General',
        date: new Date().toISOString().split('T')[0],
        minutesSpent: minsLogged,
        plannedMinutes: Number(targetTask.estimatedMinutes) || minsLogged,
        notes: `Focused on: ${targetTask.title}`,
      } as any);
    }

    setIsTimerRunning(false);
    setSecondsElapsed(0);
    setActiveTaskId(null);
    setTimerStartedAt(null);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getUrgencyBadge = (u: string) => {
    switch (u) {
      case 'high':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      case 'medium':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      default:
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    }
  };

  const activeTask = activeTaskId === null ? undefined : taskMap.get(activeTaskId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Study Planner
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Organize coursework, track focus sessions, and hit daily study targets.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 hover:opacity-95 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Study Task</span>
        </button>
      </div>

      {/* Live Focus Timer Banner (Visible when a task timer is active) */}
      {activeTask && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-500/15 via-indigo-500/15 to-purple-500/15 border border-cyan-400/30 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <Timer className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-cyan-300">
                Active Focus Session
              </span>
              <h3 className="text-sm font-semibold text-white">
                {activeTask.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-2xl font-bold text-white tabular-nums px-3 py-1 rounded-xl bg-black/40 border border-white/10">
              {formatTimer(secondsElapsed)}
            </span>
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white transition-colors"
              title={isTimerRunning ? 'Pause' : 'Resume'}
            >
              {isTimerRunning ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={handleLogFocusSession}
              className="px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 font-semibold text-xs hover:bg-emerald-300 transition-colors"
            >
              Save & Log
            </button>
            <button
              onClick={() => {
                setIsTimerRunning(false);
                setActiveTaskId(null);
                setSecondsElapsed(0);
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-300"
              title="Discard Timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span>Total Tasks</span>
            <BookOpen className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold text-white">{totalTasks}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {inProgressTasks} in progress
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {completedTasks}
            <span className="text-sm font-normal text-slate-500">
              /{totalTasks}
            </span>
          </p>
          <p className="text-[11px] text-emerald-400/80 mt-0.5">
            {totalTasks > 0
              ? `${Math.round((completedTasks / totalTasks) * 100)}% done`
              : 'Ready to start'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span>Planned Effort</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {(totalPlannedMins / 60).toFixed(1)}h
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {totalPlannedMins} mins scheduled
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0e1525]/80 border border-white/[0.07] backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
            <span>Logged Study</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white">
            {(totalActualMins / 60).toFixed(1)}h
          </p>
          <p className="text-[11px] text-amber-400/80 mt-0.5">
            {totalActualMins} mins tracked
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 rounded-2xl bg-[#0e1525]/70 border border-white/[0.07]">
        {/* Subject Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
          <button
            onClick={() => setSelectedSubject('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              selectedSubject === 'all'
                ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            All Subjects
          </button>
          {subjects.map((subj: any) => (
            <button
              key={subj.id}
              onClick={() => setSelectedSubject(String(subj.id))}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                String(selectedSubject) === String(subj.id)
                  ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {subj.code || subj.name}
            </button>
          ))}
        </div>

        {/* Status & Search */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-52">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/30 border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 rounded-xl bg-black/30 border border-white/[0.08] text-xs text-slate-300 focus:outline-none focus:border-cyan-400/40"
          >
            <option value="all">All States</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#0e1525]/60 border border-dashed border-white/[0.1] text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white">
            No study tasks match your filter
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Create a study task to assign deadlines, estimate focus hours, and track progress in IndexedDB.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task: any) => {
            const isCompleted = task.status === 'completed';
            const isInProgress = task.status === 'in_progress';
            const subjLabel =
              subjectMap[String(task.subjectId)] || 'General';
            const progressPct =
              task.estimatedMinutes > 0
                ? Math.min(
                    100,
                    Math.round(
                      ((task.actualMinutes || 0) / task.estimatedMinutes) * 100
                    )
                  )
                : 0;

            return (
              <div
                key={task.id}
                className={`group p-4 rounded-2xl border transition-all backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isCompleted
                    ? 'bg-[#0b101d]/60 border-white/[0.04] opacity-70'
                    : 'bg-[#0e1525]/85 border-white/[0.08] hover:border-cyan-400/30'
                }`}
              >
                {/* Left: Status Toggle + Title + Metadata */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    onClick={() => cycleTaskStatus(task)}
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-cyan-400 transition-colors"
                    title="Click to cycle status: Pending → In Progress → Completed"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : isInProgress ? (
                      <div className="w-5 h-5 rounded-full border-2 border-cyan-400 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-cyan-400" />
                      </div>
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/25 text-[11px] font-semibold text-indigo-300">
                        {subjLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${getUrgencyBadge(
                          task.urgency
                        )}`}
                      >
                        {task.urgency
                          ? task.urgency.charAt(0).toUpperCase() + task.urgency.slice(1)
                          : 'Low'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[11px] text-slate-400">
                        {task.priority}
                      </span>
                    </div>

                    <h3
                      className={`text-sm sm:text-base font-semibold truncate ${
                        isCompleted
                          ? 'line-through text-slate-500'
                          : 'text-slate-100'
                      }`}
                    >
                      {task.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      {task.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {task.dueDate}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {task.actualMinutes || 0}m / {task.estimatedMinutes}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Progress + Focus Timer Trigger + Delete */}
                <div className="flex items-center justify-end gap-3 shrink-0">
                  <div className="hidden md:flex flex-col items-end w-24">
                    <span className="text-[11px] text-slate-400 mb-1">
                      {progressPct}% time
                    </span>
                    <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 rounded-full"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {!isCompleted && (
                    <button
                      onClick={() => handleStartFocus(task.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                        activeTaskId === task.id
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-semibold'
                          : 'bg-white/[0.04] text-slate-200 border-white/[0.08] hover:border-cyan-400/40 hover:text-cyan-300'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {activeTaskId === task.id ? 'Focusing' : 'Focus'}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Delete Task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e1525] border border-white/[0.1] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">New Study Task</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Signals & Systems Fourier Transform Drills"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Subject
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="">General</option>
                    {subjects.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-sm text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TaskPriority)
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="Priority 1">Priority 1</option>
                    <option value="Priority 2">Priority 2</option>
                    <option value="Notes">Notes</option>
                    <option value="Regular">Regular</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Urgency
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as TaskUrgency)}
                    className="w-full px-2.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Est. Mins
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={estimatedMinutes}
                    onChange={(e) =>
                      setEstimatedMinutes(Number(e.target.value))
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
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
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudyPlannerView;
