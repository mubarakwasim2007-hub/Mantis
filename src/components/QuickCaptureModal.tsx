import React, { useEffect, useState } from 'react';
import { CheckSquare, CalendarDays, ListChecks, Target, X } from 'lucide-react';
import { db, CalendarEvent, Goal, Habit, Task } from '../db/db';

type CaptureType = 'task' | 'habit' | 'goal' | 'event';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export const QuickCaptureModal: React.FC<Props> = ({ open, onClose, onCreated }) => {
  const [type, setType] = useState<CaptureType>('task');
  const [error, setError] = useState('');
  const [subjects, setSubjects] = useState<{ id?: number; name: string; code: string }[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [taskPriority, setTaskPriority] = useState<Task['priority']>('Regular');
  const [taskSubject, setTaskSubject] = useState('');
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCategory, setHabitCategory] = useState<Habit['category']>('Academic');
  const [habitFrequency, setHabitFrequency] = useState<Habit['frequency']>('daily');
  const [habitDays, setHabitDays] = useState(7);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [goalCategory, setGoalCategory] = useState<Goal['category']>('Short-term');
  const [goalPriority, setGoalPriority] = useState<Goal['priority']>('medium');
  const [eventTitle, setEventTitle] = useState('');
  const [eventStart, setEventStart] = useState(() => new Date().toISOString().slice(0, 16));
  const [eventCategory, setEventCategory] = useState<CalendarEvent['category']>('Personal');

  useEffect(() => {
    if (open) {
      setError('');
      db.subjects.toArray().then(setSubjects).catch(() => setSubjects([]));
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      if (type === 'task') {
        if (!taskTitle.trim()) throw new Error('Task title is required.');
        await db.tasks.add({
          title: taskTitle.trim(),
          subjectId: taskSubject ? Number(taskSubject) : undefined,
          status: 'pending',
          priority: taskPriority,
          urgency: 'medium',
          dueDate: taskDue,
          estimatedMinutes: 30,
          actualMinutes: 0,
        });
      } else if (type === 'habit') {
        if (!habitTitle.trim()) throw new Error('Habit title is required.');
        const today = new Date().toISOString().slice(0, 10);
        await db.habits.add({
          title: habitTitle.trim(),
          category: habitCategory,
          frequency: habitFrequency,
          targetDays: Math.max(1, habitDays),
          currentStreak: 0,
          bestStreak: 0,
          createdAt: today,
        });
      } else if (type === 'goal') {
        if (!goalTitle.trim()) throw new Error('Goal title is required.');
        await db.goals.add({
          title: goalTitle.trim(),
          category: goalCategory,
          status: 'In Progress',
          targetDate: goalTarget,
          progress: 0,
          priority: goalPriority,
        });
      } else {
        if (!eventTitle.trim()) throw new Error('Event title is required.');
        if (!eventStart) throw new Error('Event start is required.');
        const now = new Date().toISOString();
        await db.calendarEvents.add({
          title: eventTitle.trim(),
          start: eventStart,
          allDay: false,
          category: eventCategory,
          color: eventCategory === 'Academic' ? '#22d3ee' : eventCategory === 'Deadline' ? '#fb7185' : '#818cf8',
          createdAt: now,
          updatedAt: now,
        });
      }
      onCreated?.();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save this item.');
    }
  };

  const tabs: { id: CaptureType; label: string; icon: React.ElementType }[] = [
    { id: 'task', label: 'Task', icon: ListChecks },
    { id: 'habit', label: 'Habit', icon: CheckSquare },
    { id: 'goal', label: 'Goal', icon: Target },
    { id: 'event', label: 'Event', icon: CalendarDays },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 px-4 py-8 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form onSubmit={handleSubmit} className="glass-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-white">Quick capture</p>
            <p className="mt-1 text-xs text-slate-400">Create and save directly to local storage.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close quick capture" className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.03] p-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => { setType(id); setError(''); }} className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium ${type === id ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/20' : 'text-slate-400 hover:text-white'}`}>
              <Icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {type === 'task' && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs text-slate-400">Task title<input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="What needs to be done?" className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder-slate-500" /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-400">Due date<input type="date" value={taskDue} onChange={(event) => setTaskDue(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white" /></label>
              <label className="text-xs text-slate-400">Priority<select value={taskPriority} onChange={(event) => setTaskPriority(event.target.value as Task['priority'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>Regular</option><option>Priority 1</option><option>Priority 2</option><option>Notes</option></select></label>
              <label className="text-xs text-slate-400">Subject<select value={taskSubject} onChange={(event) => setTaskSubject(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option value="">None</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name || subject.code}</option>)}</select></label>
            </div>
          </div>
        )}

        {type === 'habit' && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs text-slate-400">Habit title<input value={habitTitle} onChange={(event) => setHabitTitle(event.target.value)} placeholder="Daily practice" className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder-slate-500" /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-400">Category<select value={habitCategory} onChange={(event) => setHabitCategory(event.target.value as Habit['category'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>Academic</option><option>Wellness</option><option>Lab Skills</option></select></label>
              <label className="text-xs text-slate-400">Frequency<select value={habitFrequency} onChange={(event) => setHabitFrequency(event.target.value as Habit['frequency'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>daily</option><option>weekdays</option><option>weekly</option></select></label>
              <label className="text-xs text-slate-400">Target days<input type="number" min={1} value={habitDays} onChange={(event) => setHabitDays(Number(event.target.value))} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white" /></label>
            </div>
          </div>
        )}

        {type === 'goal' && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs text-slate-400">Goal title<input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="What do you want to achieve?" className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder-slate-500" /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-400">Target date<input type="date" value={goalTarget} onChange={(event) => setGoalTarget(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white" /></label>
              <label className="text-xs text-slate-400">Category<select value={goalCategory} onChange={(event) => setGoalCategory(event.target.value as Goal['category'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>Current</option><option>Short-term</option><option>Long-term</option></select></label>
              <label className="text-xs text-slate-400">Priority<select value={goalPriority} onChange={(event) => setGoalPriority(event.target.value as Goal['priority'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>high</option><option>medium</option><option>low</option></select></label>
            </div>
          </div>
        )}

        {type === 'event' && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs text-slate-400">Event title<input value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} placeholder="Calendar event" className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder-slate-500" /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs text-slate-400">Start<input type="datetime-local" value={eventStart} onChange={(event) => setEventStart(event.target.value)} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white" /></label>
              <label className="text-xs text-slate-400">Category<select value={eventCategory} onChange={(event) => setEventCategory(event.target.value as CalendarEvent['category'])} className="mt-1.5 w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white"><option>Academic</option><option>Personal</option><option>Focus</option><option>Deadline</option><option>Other</option></select></label>
            </div>
          </div>
        )}

        {error && <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-slate-300">Cancel</button>
          <button type="submit" className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950">Create</button>
        </div>
      </form>
    </div>
  );
};
