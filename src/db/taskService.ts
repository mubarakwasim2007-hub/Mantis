import { db, Subtask, Task } from './db.ts';

export const addTaskRecord = (task: Omit<Task, 'id'>) => db.tasks.add({ ...task, createdAt: task.createdAt || new Date().toISOString() });
export const updateTaskRecord = (id: number, updates: Partial<Task>) => db.tasks.update(id, updates);
export async function completeTask(id: number): Promise<void> {
  const task = await db.tasks.get(id);
  if (!task) return;
  await db.transaction('rw', db.tasks, db.subtasks, async () => {
    await db.tasks.update(id, { status: 'completed', completedAt: new Date().toISOString() });
    if (task.recurrence && task.recurrenceKey) {
      const existing = await db.tasks.where('recurrenceKey').equals(task.recurrenceKey).toArray();
      if (existing.filter((item) => item.id !== id && item.dueDate > task.dueDate).length === 0) {
        const next = new Date(`${task.dueDate}T12:00:00`);
        if (task.recurrence === 'daily') next.setDate(next.getDate() + 1);
        else if (task.recurrence === 'weekly') next.setDate(next.getDate() + 7);
        else next.setMonth(next.getMonth() + 1);
        const nextDate = next.toISOString().slice(0, 10);
        const { id: _id, completedAt: _completedAt, status: _status, dueDate: _dueDate, ...rest } = task;
        await db.tasks.add({ ...rest, dueDate: nextDate, status: 'pending', recurrenceKey: task.recurrenceKey, createdAt: new Date().toISOString() });
      }
    }
  });
}
export const getSubtasks = (taskId: number) => db.subtasks.where('taskId').equals(taskId).sortBy('sortOrder');
export const addSubtask = (subtask: Omit<Subtask, 'id'>) => db.subtasks.add(subtask);
export const toggleSubtask = async (subtask: Subtask) => db.subtasks.update(subtask.id!, { completed: !subtask.completed, completedAt: !subtask.completed ? new Date().toISOString() : undefined });
export const deleteTaskWithChildren = async (id: number) => db.transaction('rw', db.tasks, db.subtasks, async () => { await db.tasks.delete(id); await db.subtasks.where('taskId').equals(id).delete(); });
