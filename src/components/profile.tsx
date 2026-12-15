import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, X } from 'lucide-react';

export interface UserProfile {
  firstName: string;
  lastName: string;
  course: string;
  college: string;
  campus: string;
  academicYear: string;
  semester: string;
  cgpa: string;
}

export const emptyProfile: UserProfile = { firstName: '', lastName: '', course: '', college: '', campus: '', academicYear: '', semester: '', cgpa: '' };
const PROFILE_KEY = 'mantis_user_profile';

export function readProfile(): UserProfile {
  try { return { ...emptyProfile, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') }; } catch { return emptyProfile; }
}

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile>(readProfile);
  useEffect(() => {
    const sync = () => setProfile(readProfile());
    window.addEventListener('mantis-profile-updated', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('mantis-profile-updated', sync); window.removeEventListener('storage', sync); };
  }, []);
  return profile;
}

export function saveProfile(profile: UserProfile) {
  const cleaned = Object.fromEntries(Object.entries(profile).map(([key, value]) => [key, value.trim()])) as UserProfile;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(cleaned));
  window.dispatchEvent(new Event('mantis-profile-updated'));
}

export function profileName(profile: UserProfile) { return [profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'User'; }
export function profileInitials(profile: UserProfile) { return `${profile.firstName[0] || 'U'}${profile.lastName[0] || ''}`.toUpperCase(); }

const fields: Array<[keyof UserProfile, string, string]> = [
  ['firstName', 'First Name', 'Enter your first name'], ['lastName', 'Last Name', 'Enter your last name'],
  ['course', 'Course / Degree', 'Enter your course'], ['college', 'College / University', 'Enter your college'],
  ['campus', 'Campus', 'Enter your campus'], ['academicYear', 'Academic Year', 'e.g. 2nd Year'],
  ['semester', 'Semester', 'e.g. 4th Semester'], ['cgpa', 'CGPA', 'e.g. 9.47'],
];

export const ProfileModal: React.FC<{ open: boolean; onClose: () => void; profile: UserProfile }> = ({ open, onClose, profile }) => {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setDraft(profile); setError(''); } }, [open, profile]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <form onSubmit={(e) => { e.preventDefault(); if (!draft.firstName.trim()) { setError('First Name is required.'); return; } saveProfile(draft); onClose(); }} className="glass-card w-full max-w-2xl rounded-3xl border border-white/20 p-6 shadow-2xl">
      <div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold text-white">Edit Profile</h2><p className="mt-1 text-xs text-slate-400">Your profile is saved locally on this device.</p></div><button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button></div>
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key, label, placeholder]) => <label key={key} className="space-y-1.5"><span className="text-xs font-semibold text-slate-300">{label}{key === 'firstName' && <span className="text-cyan-300"> *</span>}</span><input value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} placeholder={placeholder} className="w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/50" /></label>)}</div>
      {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
      <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs text-slate-300 hover:bg-white/10">Cancel</button><button type="submit" className="rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400">Save Profile</button></div>
    </form>
  </div>;
};

export const ProfileSummary: React.FC<{ profile: UserProfile; onEdit: () => void }> = ({ profile, onEdit }) => {
  const name = profileName(profile); const initials = profileInitials(profile);
  const academic = [profile.academicYear, profile.semester].filter(Boolean).join(' • ');
  const institution = [profile.college, profile.campus].filter(Boolean).join(' • ');
  return <div className="flex items-center gap-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-cyan-300 bg-gradient-to-br from-cyan-500 via-blue-500 to-indigo-600 text-xl font-bold text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.4)]">{initials}</div><div className="min-w-0 flex-1 space-y-1"><h3 className="text-lg font-bold text-white">{name}</h3>{profile.course && <p className="text-xs font-medium text-cyan-300">{profile.course}</p>}{institution && <p className="text-xs text-slate-300">{institution}</p>}{(academic || profile.cgpa) && <div className="flex flex-wrap items-center gap-2 pt-1">{academic && <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-mono text-slate-200">{academic}</span>}{profile.cgpa && <span className="rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-emerald-300">CGPA: {profile.cgpa}</span>}</div>}</div><button type="button" onClick={onEdit} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/20"><Pencil className="h-3.5 w-3.5" /> Edit Profile</button></div>;
};
