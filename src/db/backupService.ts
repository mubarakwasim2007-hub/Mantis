import { db } from './db.ts';

export const BACKUP_VERSION = 1;
const TABLES = ['subjects', 'tasks', 'habits', 'habitLogs', 'goals', 'notes', 'studySessions', 'calendarEvents', 'focusSessions', 'activeFocusSession', 'subtasks', 'taskTemplates'] as const;
type TableName = typeof TABLES[number];
export type BackupPayload = { app: 'Mantis'; version: number; exportedAt: string; data: Record<TableName, unknown[]>; localSettings: Record<string, string> };

export async function createBackup(): Promise<BackupPayload> {
  const data = {} as Record<TableName, unknown[]>;
  const tables = await Promise.all(
    TABLES.map(async (table) => [table, await (db[table] as any).toArray()] as const)
  );
  for (const [table, records] of tables) data[table] = records;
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
  const RESTORE_CHUNK_SIZE = 500;
  const localSettingChanges = Object.entries(backup.localSettings || {});
  const previousLocalSettings = new Map<string, string | null>();

  await db.transaction('rw', TABLES.map((name) => db[name]) as any, async () => {
    if (replace) for (const table of TABLES) await (db[table] as any).clear();
    for (const table of TABLES) idMaps[table] = new Map();
    for (const table of TABLES) {
      if (table === 'activeFocusSession') continue;
      const sources = backup.data[table] as any[];
      for (let offset = 0; offset < sources.length; offset += RESTORE_CHUNK_SIZE) {
        const chunk = sources.slice(offset, offset + RESTORE_CHUNK_SIZE);
        const records = chunk.map((source) => {
          const record = { ...source };
          delete record.id;
          if (table === 'habitLogs' && record.habitId) record.habitId = idMaps.habits.get(record.habitId) || record.habitId;
          if (table === 'subtasks' && record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId;
          if (table === 'calendarEvents') { if (record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId; if (record.subjectId) record.subjectId = idMaps.subjects.get(record.subjectId) || record.subjectId; }
          if (table === 'focusSessions') { if (record.taskId) record.taskId = idMaps.tasks.get(record.taskId) || record.taskId; if (record.subjectId) record.subjectId = idMaps.subjects.get(record.subjectId) || record.subjectId; }
          return { source, record };
        });

        if (records.length === 0) continue;
        const lastInsertedId = await (db[table] as any).bulkAdd(
          records.map(({ record }) => record)
        ) as number;
        const firstInsertedId = lastInsertedId - records.length + 1;
        records.forEach(({ source }, index) => {
          if (typeof source.id === 'number') {
            idMaps[table].set(source.id, firstInsertedId + index);
          }
        });
        imported += records.length;
      }
    }
    if (backup.data.activeFocusSession.length > 0) {
      await db.activeFocusSession.put(backup.data.activeFocusSession[0] as any);
      imported++;
    }
  });

  for (const [key] of localSettingChanges) {
    previousLocalSettings.set(key, localStorage.getItem(key));
  }
  try {
    for (const [key, value] of localSettingChanges) localStorage.setItem(key, value);
  } catch (error) {
    for (const [key, previousValue] of previousLocalSettings) {
      if (previousValue === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previousValue);
    }
    throw error;
  }
  return imported;
}
