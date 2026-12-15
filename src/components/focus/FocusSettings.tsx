import React from 'react';
import { FocusSettings } from '../../db/focusService';

interface Props {
  settings: FocusSettings;
  dailyTarget: number;
  onChangeSettings: (settings: FocusSettings) => void;
  onChangeTarget: (minutes: number) => void;
}

export const FocusSettingsPanel: React.FC<Props> = ({ settings, dailyTarget, onChangeSettings, onChangeTarget }) => {
  const set = (key: keyof FocusSettings, value: number) => onChangeSettings({ ...settings, [key]: Math.max(1, value) });
  return (
    <div className="glass-card rounded-3xl p-5 border border-white/10">
      <h3 className="text-sm font-semibold text-white">Timer settings</h3>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ['focusMinutes', 'Focus'],
          ['shortBreakMinutes', 'Short break'],
          ['longBreakMinutes', 'Long break'],
          ['longBreakAfter', 'Break after'],
        ] as [keyof FocusSettings, string][]).map(([key, label]) => (
          <label key={key} className="text-[11px] text-slate-400">
            {label}
            <input type="number" min={1} value={settings[key]} onChange={(event) => set(key, Number(event.target.value))}
              className="mt-1.5 w-full rounded-xl glass-input px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-cyan-400" />
          </label>
        ))}
      </div>
      <label className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-300">
        <span>Daily focus target</span>
        <span className="flex items-center gap-2">
          <input type="number" min={0} value={dailyTarget} onChange={(event) => onChangeTarget(Number(event.target.value))}
            className="w-24 rounded-xl glass-input px-3 py-2 text-right text-sm text-white outline-none focus:ring-1 focus:ring-cyan-400" />
          min
        </span>
      </label>
    </div>
  );
};
