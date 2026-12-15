import Dexie, { Table } from 'dexie';

export interface Subject {
  id?: number;
  name: string;
  code: string;
  instructor?: string;
  priority: 'High' | 'Medium' | 'Low';
  targetHours: number;
  color?: string;
  lab?: string;
  nextClass?: string;
  status?: string;
}

export interface Task {
  id?: number;
  subjectId?: number;
  courseCode?: string;
  title: string;
  status: 'pending' | 'completed' | 'in_progress';
  priority: 'Priority 1' | 'Priority 2' | 'Notes' | 'Regular';
  urgency: 'high' | 'medium' | 'low';
  dueDate: string;
  duration?: string;
  estimatedMinutes: number;
  actualMinutes: number;
  description?: string;
  startDate?: string;
  category?: string;
  tags?: string[];
  createdAt?: string;
  completedAt?: string;
  recurrence?: string;
  recurrenceKey?: string;
}

export interface Subtask { id?: number; taskId: number; title: string; completed: boolean; sortOrder: number; createdAt: string; completedAt?: string; }
export interface TaskTemplate { id?: number; name: string; task: Omit<Task, 'id' | 'createdAt' | 'completedAt'>; createdAt: string; }

export interface Habit {
  id?: number;
  title: string;
  category: 'Academic' | 'Wellness' | 'Lab Skills';
  frequency: 'daily' | 'weekdays' | 'weekly';
  targetDays: number;
  currentStreak: number;
  bestStreak: number;
  timeEstimate?: string;
  createdAt: string;
}

export interface HabitLog {
  id?: number;
  habitId: number;
  date: string; // 'YYYY-MM-DD'
  completed: boolean;
}

export interface Goal {
  id?: number;
  title: string;
  category: 'Current' | 'Short-term' | 'Long-term';
  status: 'Near Completion' | 'On Track' | 'In Progress' | 'Research Phase';
  statusColor?: string;
  targetDate: string;
  progress: number;
  priority: 'high' | 'medium' | 'low';
  description?: string;
  milestones?: { id: string; title: string; done: boolean }[];
}

export interface Note {
  id?: number;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

export interface StudySession {
  id?: number;
  subjectId?: number;
  courseCode?: string;
  date: string; // 'YYYY-MM-DD'
  minutesSpent: number;
  plannedMinutes?: number;
  notes?: string;
}

export type FocusSessionType = 'focus' | 'short-break' | 'long-break' | 'stopwatch';

export interface FocusSession {
  id?: number;
  startTimestamp: number;
  endTimestamp: number;
  durationMs: number;
  sessionType: FocusSessionType;
  completed: boolean;
  taskId?: number;
  subjectId?: number;
  customActivity?: string;
  notes?: string;
  createdAt: string;
}

export interface ActiveFocusSession {
  id: number;
  mode: 'pomodoro' | 'stopwatch';
  sessionType: FocusSessionType;
  startedAt: number;
  pausedDurationMs: number;
  targetDurationMs: number;
  isPaused: boolean;
  completedPomodoros: number;
  taskId?: number;
  subjectId?: number;
  customActivity?: string;
  notes?: string;
  updatedAt: number;
}

export interface CalendarEvent {
  id?: number;
  title: string;
  description?: string;
  start: string;
  end?: string;
  allDay?: boolean;
  category: 'Academic' | 'Personal' | 'Focus' | 'Deadline' | 'Other';
  color: string;
  recurrence?: string;
  reminderMinutes?: number;
  taskId?: number;
  subjectId?: number;
  createdAt: string;
  updatedAt: string;
}

export class MantisDatabase extends Dexie {
  subjects!: Table<Subject, number>;
  tasks!: Table<Task, number>;
  habits!: Table<Habit, number>;
  habitLogs!: Table<HabitLog, number>;
  goals!: Table<Goal, number>;
  notes!: Table<Note, number>;
  studySessions!: Table<StudySession, number>;
  calendarEvents!: Table<CalendarEvent, number>;
  focusSessions!: Table<FocusSession, number>;
  activeFocusSession!: Table<ActiveFocusSession, number>;
  subtasks!: Table<Subtask, number>;
  taskTemplates!: Table<TaskTemplate, number>;

  constructor() {
    super('MantisDB');
    this.version(1).stores({
      subjects: '++id, name, priority, targetHours',
      tasks: '++id, subjectId, title, status, priority, urgency, dueDate, estimatedMinutes, actualMinutes',
      habits: '++id, title, frequency, targetDays, currentStreak, bestStreak, createdAt',
      habitLogs: '++id, habitId, date, completed, [habitId+date]',
      goals: '++id, title, category, status, targetDate, progress, priority',
      notes: '++id, title, content, updatedAt',
      studySessions: '++id, subjectId, date, minutesSpent',
    });
    this.version(2).stores({
      subjects: '++id, name, priority, targetHours',
      tasks: '++id, subjectId, title, status, priority, urgency, dueDate, estimatedMinutes, actualMinutes',
      habits: '++id, title, frequency, targetDays, currentStreak, bestStreak, createdAt',
      habitLogs: '++id, habitId, date, completed, [habitId+date]',
      goals: '++id, title, category, status, targetDate, progress, priority',
      notes: '++id, title, content, updatedAt',
      studySessions: '++id, subjectId, date, minutesSpent',
      calendarEvents: '++id, title, start, end, category, taskId, subjectId, recurrence',
    });
    this.version(3).stores({
      subjects: '++id, name, priority, targetHours',
      tasks: '++id, subjectId, title, status, priority, urgency, dueDate, estimatedMinutes, actualMinutes',
      habits: '++id, title, frequency, targetDays, currentStreak, bestStreak, createdAt',
      habitLogs: '++id, habitId, date, completed, [habitId+date]',
      goals: '++id, title, category, status, targetDate, progress, priority',
      notes: '++id, title, content, updatedAt',
      studySessions: '++id, subjectId, date, minutesSpent',
      calendarEvents: '++id, title, start, end, category, taskId, subjectId, recurrence',
      focusSessions: '++id, startTimestamp, endTimestamp, sessionType, completed, taskId, subjectId, createdAt',
      activeFocusSession: 'id, mode, sessionType, isPaused, updatedAt',
    });
    this.version(4).stores({
      subjects: '++id, name, priority, targetHours', tasks: '++id, subjectId, title, status, priority, urgency, dueDate, estimatedMinutes, actualMinutes, createdAt, recurrenceKey',
      habits: '++id, title, frequency, targetDays, currentStreak, bestStreak, createdAt', habitLogs: '++id, habitId, date, completed, [habitId+date]',
      goals: '++id, title, category, status, targetDate, progress, priority', notes: '++id, title, content, updatedAt', studySessions: '++id, subjectId, date, minutesSpent',
      calendarEvents: '++id, title, start, end, category, taskId, subjectId, recurrence', focusSessions: '++id, startTimestamp, endTimestamp, sessionType, completed, taskId, subjectId, createdAt', activeFocusSession: 'id, mode, sessionType, isPaused, updatedAt',
      subtasks: '++id, taskId, completed, sortOrder, createdAt', taskTemplates: '++id, name, createdAt',
    });
  }
}

export const db = new MantisDatabase();
