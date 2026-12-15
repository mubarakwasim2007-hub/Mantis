import { db } from './db.ts';

export const BACKUP_VERSION = 1;
const TABLES = ['subjects', 'tasks', 'habits', 'habitLogs', 'goals', 'notes', 'studySessions', 'calendarEvents', 'focusSessions', 'activeFocusSession', 'subtasks', 'taskTemplates'] as const;
type TableName = typeof TABLES[number];
export type BackupPayload = { app: 'Mantis'; version: number; exportedAt: string; data: Record<TableName, unknown[]>; localSettings: Record<string, string> };

export async function createBackup(): Promise<BackupPayload> {
  const data = {} as Record<TableName, unknown[]>;
  for (const table of TABLES) data[table] = await (db[table] as any).toArray();
  const localSettings: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key?.startsWith('mantis_')) localSettings[key] = localStorage.getItem(key) || ''; }
  return { app: 'Mantis', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data, localSettings };
}

export function validateBackup(value: unknown): BackupPayload {
  if (!value || typeof value !== 'object') throw new Error('Backup must be a JSON object.');
  const backup = value as Partial<BackupPayload>;
  if (backup.app !== 'Mantis' || backup.version !== BACKUP_VERSION || !backup.data) throw new Error('Unsupported or invalid Mantis backup.');
  for (const table of TABLES) if (!Array.isArray(backup.data[table])) throw new Error(`Backup is missing the ${table} table.`);
  return backup as BackupPayload;
}

export async function restoreBackup(backup: BackupPayload, replace = false): Promise<number> {
  const idMaps: Record<string, Map<number, number>> = {};
  let imported = 0;
  await db.transaction('rw', TABLES.map((name) => db[name]) as any, async () => {
    if (replace) for (const table of TABLES) await (db[table] as any).clear();
    for (const table of TABLES) idMaps[table] = new Map();
    for (const table of TABLES) {
      if (table === 'activeFocusSession') continue;
      for (const source of backup.data[table] as any[]) {
        const record = { ...source }; delete record.id;
        if (table === 'habitLogs' && record.habitId) record.habitId = idMaps.habits.get(record.habitId) || record.habitId;
        if (table === 'subtasks' && record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId;
        if (table === 'calendarEvents') { if (record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId; if (record.subjectId) record.subjectId = idMaps.subjects.get(record.subjectId) || record.subjectId; }
        if (table === 'focusSessions') { if (record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId; if (record.subjectId) record.subjectId = idMaps.subjects.get(record.subjectId) || record.subjectId; }
        const newId = await (db[table] as any).add(record);
        if (source.id) idMaps[table].set(source.id, newId);
        imported++;
      }
    }
    if (backup.data.activeFocusSession.length > 0) {
      await db.activeFocusSession.put(backup.data.activeFocusSession[0] as any);
      imported++;
    }
    for (const [key, value] of Object.entries(backup.localSettings || {})) localStorage.setItem(key, value);
  });
  return imported;
}
