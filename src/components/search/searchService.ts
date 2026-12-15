import { db } from '../../db/db';

export type SearchEntity = 'Task' | 'Habit' | 'Goal' | 'Note' | 'Subject' | 'Calendar';

export interface SearchResult {
  id: string;
  entity: SearchEntity;
  title: string;
  subtitle?: string;
  tab: 'tasks' | 'habits' | 'goals' | 'notes' | 'planner' | 'calendar';
}

export async function searchWorkspace(query: string): Promise<SearchResult[]> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const [tasks, habits, goals, notes, subjects, events] = await Promise.all([
    db.tasks.toArray(),
    db.habits.toArray(),
    db.goals.toArray(),
    db.notes.toArray(),
    db.subjects.toArray(),
    db.calendarEvents.toArray(),
  ]);

  const matches = (value?: string) => (value || '').toLowerCase().includes(normalized);
  const results: SearchResult[] = [];

  tasks.filter((item) => matches(item.title) || matches(item.courseCode))
    .slice(0, 6).forEach((item) => results.push({
      id: `task-${item.id}`, entity: 'Task', title: item.title,
      subtitle: item.status === 'completed' ? 'Completed' : item.dueDate,
      tab: 'tasks',
    }));
  habits.filter((item) => matches(item.title) || matches(item.category))
    .slice(0, 5).forEach((item) => results.push({
      id: `habit-${item.id}`, entity: 'Habit', title: item.title,
      subtitle: `${item.category} • ${item.frequency}`,
      tab: 'habits',
    }));
  goals.filter((item) => matches(item.title) || matches(item.description) || matches(item.category))
    .slice(0, 5).forEach((item) => results.push({
      id: `goal-${item.id}`, entity: 'Goal', title: item.title,
      subtitle: `${item.progress}% • ${item.targetDate}`,
      tab: 'goals',
    }));
  notes.filter((item) => matches(item.title) || matches(item.content) || matches(item.category))
    .slice(0, 5).forEach((item) => results.push({
      id: `note-${item.id}`, entity: 'Note', title: item.title,
      subtitle: item.category,
      tab: 'notes',
    }));
  subjects.filter((item) => matches(item.name) || matches(item.code) || matches(item.instructor))
    .slice(0, 5).forEach((item) => results.push({
      id: `subject-${item.id}`, entity: 'Subject', title: item.name,
      subtitle: item.code,
      tab: 'planner',
    }));
  events.filter((item) => matches(item.title) || matches(item.description) || matches(item.category))
    .slice(0, 5).forEach((item) => results.push({
      id: `event-${item.id}`, entity: 'Calendar', title: item.title,
      subtitle: `${item.category} • ${item.start}`,
      tab: 'calendar',
    }));

  return results.sort((a, b) => {
    const aExact = a.title.toLowerCase() === normalized ? 1 : 0;
    const bExact = b.title.toLowerCase() === normalized ? 1 : 0;
    return bExact - aExact;
  }).slice(0, 24);
}
