import React, { useState } from 'react';
import { Keyboard, Shield, Sliders, RotateCcw, Save, Download, Upload } from 'lucide-react';
import { db } from '../db/db.ts';
import { createBackup, restoreBackup, validateBackup } from '../db/backupService.ts';
import { ProfileModal, ProfileSummary, useProfile } from './profile.tsx';

export const SettingsView: React.FC = () => {
  const [glassBlur, setGlassBlur] = useState(() => Number(localStorage.getItem('mantis_glass_blur') || 24));
  const [ambientGlow, setAmbientGlow] = useState(() => localStorage.getItem('mantis_ambient_glow') !== 'false');
  const [dailyReminders, setDailyReminders] = useState(() => localStorage.getItem('mantis_daily_reminders') !== 'false');
  const [resetConfirm, setResetConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPreview, setBackupPreview] = useState<number | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const profile = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSaveSettings = () => {
    localStorage.setItem('mantis_glass_blur', String(glassBlur));
    localStorage.setItem('mantis_ambient_glow', String(ambientGlow));
    localStorage.setItem('mantis_daily_reminders', String(dailyReminders));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const handleExport = async () => {
    setBackupBusy(true);
    setBackupMessage('Creating backup...');
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      const backup = await createBackup();
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = `mantis-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setBackupMessage('Backup exported successfully.');
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Backup export failed.');
    } finally {
      setBackupBusy(false);
    }
  };
  const handleFile = async (file: File | null) => {
    if (!file) return; try { const parsed = validateBackup(JSON.parse(await file.text())); setBackupFile(file); setBackupPreview(Object.values(parsed.data).reduce((sum, records) => sum + records.length, 0)); setBackupMessage('Backup validated. Choose merge or replace.'); } catch (error) { setBackupMessage(error instanceof Error ? error.message : 'Backup validation failed.'); setBackupFile(null); setBackupPreview(null); }
  };
  const handleImport = async (replace: boolean) => {
    if (!backupFile) return;
    if (replace && !window.confirm('Replace all local data with this backup?')) return;
    setBackupBusy(true);
    setBackupMessage(replace ? 'Replacing local data...' : 'Restoring backup...');
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      const parsed = validateBackup(JSON.parse(await backupFile.text()));
      const count = await restoreBackup(parsed, replace);
      setBackupMessage(`${count} records restored successfully.`);
      setBackupFile(null);
      setBackupPreview(null);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Restore failed.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleResetData = async () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      return;
    }
    await db.transaction(
      'rw',
      [db.subjects, db.tasks, db.habits, db.habitLogs, db.goals, db.notes, db.studySessions, db.calendarEvents, db.focusSessions, db.activeFocusSession, db.subtasks, db.taskTemplates],
      async () => {
        await db.subjects.clear();
        await db.tasks.clear();
        await db.habits.clear();
        await db.habitLogs.clear();
        await db.goals.clear();
        await db.notes.clear();
        await db.studySessions.clear();
        await db.calendarEvents.clear();
        await db.focusSessions.clear();
        await db.activeFocusSession.clear();
        await db.subtasks.clear();
        await db.taskTemplates.clear();
      }
    );
    localStorage.removeItem('mantis_db_clean_preloaded_subjects_v4');
    setGlassBlur(24);
    setAmbientGlow(true);
    setDailyReminders(true);
    setResetConfirm(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 max-w-4xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-['Plus_Jakarta_Sans']">
          Settings & Student Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Local-first offline workspace preferences • 100% on-device IndexedDB storage
        </p>
      </div>

      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/20 space-y-6">
        {/* Real User Profile Section */}
        <div className="pb-6 border-b border-white/10"><ProfileSummary profile={profile} onEdit={() => setProfileOpen(true)} /></div>
        <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} profile={profile} />

        {/* Visual Experience Settings */}
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>Liquid Glass Visual Aesthetics</span>
          </h4>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Backdrop Glass Blur</span>
              <span className="font-mono text-cyan-300">{glassBlur}px</span>
            </div>
            <input
              type="range"
              min="8"
              max="40"
              value={glassBlur}
              onChange={(e) => setGlassBlur(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-slate-200">Ambient Background Glow</p>
              <p className="text-xs text-slate-400">Deep slate and muted indigo lighting</p>
            </div>
            <button
              onClick={() => setAmbientGlow(!ambientGlow)}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 ${
                ambientGlow ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  ambientGlow ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-slate-200">Daily Study Reminders</p>
              <p className="text-xs text-slate-400">Keep track of your real current semester subjects</p>
            </div>
            <button
              onClick={() => setDailyReminders(!dailyReminders)}
              className={`w-12 h-6 rounded-full transition-colors relative p-1 ${
                dailyReminders ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  dailyReminders ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Keyboard Shortcuts Section */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-violet-300" />
            <span>Keyboard Shortcuts</span>
          </h4>
          <p className="text-xs text-slate-400">
            Use these shortcuts to move quickly between search and capture.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['Open search', 'Ctrl / Cmd', 'K'],
              ['Quick capture', 'Ctrl / Cmd', 'N'],
              ['Close a dialog', 'Esc', ''],
              ['Move in search', 'Arrow Up / Down', ''],
              ['Open selected result', 'Enter', ''],
            ].map(([action, modifier, key]) => (
              <div
                key={action}
                className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-2"
              >
                <span className="text-xs font-medium text-slate-300">{action}</span>
                <span className="flex shrink-0 items-center gap-1.5 text-[10px] text-slate-400">
                  <kbd className="rounded-md border border-white/10 bg-black/25 px-2 py-1 font-mono text-slate-200">
                    {modifier}
                  </kbd>
                  {key && (
                    <>
                      <span>+</span>
                      <kbd className="rounded-md border border-white/10 bg-black/25 px-2 py-1 font-mono text-slate-200">
                        {key}
                      </kbd>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            Ctrl/Cmd+N is available outside text fields so it does not interrupt typing.
          </p>
        </div>

        {/* Database & Privacy Section */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-sm font-semibold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Local Storage & Privacy</span>
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            All tasks, habits, goals, notes, and study sessions are saved exclusively on your local device in IndexedDB. No cloud storage, no account tracking, and 100% offline-first.
          </p>

          <div className="pt-2">
            <button
              onClick={handleResetData}
              type="button"
              className={`px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-all ${
                resetConfirm
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-slate-300'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {resetConfirm
                  ? 'Confirm Clear All App Data'
                  : 'Reset App Data'}
              </span>
            </button>
            {resetConfirm && (
              <button
                onClick={() => setResetConfirm(false)}
                type="button"
                className="ml-3 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-sm font-semibold text-white">Backup & Restore</h4>
          <p className="text-xs text-slate-400">Export your local data or restore a validated Mantis backup.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={backupBusy} onClick={handleExport} className="flex items-center gap-2 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"><Download className="h-3.5 w-3.5" /> {backupBusy ? 'Working...' : 'Export backup'}</button>
            <label className={`flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-200 ${backupBusy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}><Upload className="h-3.5 w-3.5" /> Choose backup<input type="file" accept="application/json,.json" disabled={backupBusy} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] || null)} /></label>
          </div>
          {backupPreview !== null && <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300"><span>{backupPreview} records validated</span><button type="button" disabled={backupBusy} onClick={() => handleImport(false)} className="rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-emerald-200 disabled:cursor-not-allowed disabled:opacity-60">Merge</button><button type="button" disabled={backupBusy} onClick={() => handleImport(true)} className="rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-rose-200 disabled:cursor-not-allowed disabled:opacity-60">Replace</button></div>}
          {backupMessage && <p className="text-xs text-cyan-200">{backupMessage}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
          {saved && <span className="text-xs text-emerald-300">Settings saved locally</span>}
          <button type="button" onClick={handleSaveSettings} className="px-5 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors">
            <Save className="w-3.5 h-3.5" />
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
