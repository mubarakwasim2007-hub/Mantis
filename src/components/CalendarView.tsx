import React, { useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, Plus, Trash2, X } from 'lucide-react';
import { db, CalendarEvent } from '../db/db.ts';
import { addCalendarEvent, deleteCalendarEvent, updateCalendarEvent } from '../db/dbService.ts';

type Draft = { id?: number; title: string; description: string; start: string; end: string; allDay: boolean; category: CalendarEvent['category']; color: string; recurrence: string; reminderMinutes: number };
const emptyDraft = (start = ''): Draft => ({ title: '', description: '', start, end: '', allDay: false, category: 'Personal', color: '#22d3ee', recurrence: '', reminderMinutes: 0 });
const toInputDate = (value: Date) => { const pad = (n: number) => String(n).padStart(2, '0'); return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`; };

export const CalendarView: React.FC = () => {
  const events = useLiveQuery(() => db.calendarEvents.toArray(), []) || [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState('');
  const calendarEvents = useMemo(() => [...events.map((event) => ({
    id: String(event.id), title: event.title, start: event.start, end: event.end, allDay: event.allDay,
    backgroundColor: event.color, borderColor: event.color, extendedProps: event,
    ...(event.recurrence ? { recurrenceRule: event.recurrence } : {}),
  })), ...tasks.filter((task) => task.status !== 'completed' && task.dueDate).map((task) => ({
    id: `task-${task.id}`, title: `Deadline: ${task.title}`, start: `${task.dueDate}T23:59:00`, allDay: false,
    backgroundColor: '#f59e0b', borderColor: '#f59e0b', editable: false, extendedProps: { source: 'task', task },
  }))], [events, tasks]);

  const openNew = (start = '') => setDraft(emptyDraft(start));
  const openExisting = (event: CalendarEvent) => setDraft({ id: event.id, title: event.title, description: event.description || '', start: event.start.slice(0, 16), end: event.end?.slice(0, 16) || '', allDay: !!event.allDay, category: event.category, color: event.color, recurrence: event.recurrence || '', reminderMinutes: event.reminderMinutes || 0 });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft?.title.trim() || !draft.start) return;
    const payload = { title: draft.title.trim(), description: draft.description.trim(), start: draft.start, end: draft.end || undefined, allDay: draft.allDay, category: draft.category, color: draft.color, recurrence: draft.recurrence || undefined, reminderMinutes: Number(draft.reminderMinutes) || 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    if (draft.id) await updateCalendarEvent(draft.id, payload); else await addCalendarEvent(payload);
    setDraft(null);
  };
  const moveOrResize = async (info: any) => {
    const id = Number(info.event.id);
    await updateCalendarEvent(id, { start: info.event.start?.toISOString(), end: info.event.end?.toISOString() || undefined, allDay: info.event.allDay });
  };
  const remove = async () => { if (draft?.id) await deleteCalendarEvent(draft.id); setDraft(null); };

  return <div className="flex-1 min-w-0 max-w-7xl mx-auto w-full px-4 md:px-8 py-6 space-y-5">
    <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl md:text-3xl font-bold text-white">Calendar</h1><p className="mt-1 text-sm text-slate-400">Plan academic and personal time in one local calendar.</p></div><button type="button" onClick={() => openNew()} className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"><Plus className="w-4 h-4" /> New event</button></div>
    {notice && <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">{notice}</div>}
    <div className="glass-card rounded-3xl p-3 sm:p-5 border border-white/15 calendar-shell"><FullCalendar plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]} initialView="dayGridMonth" headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' }} buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day', list: 'Agenda' }} events={calendarEvents} editable selectable droppable dateClick={(info) => openNew(info.dateStr.includes('T') ? info.dateStr.slice(0, 16) : `${info.dateStr}T09:00`)} eventClick={(info) => { if (info.event.extendedProps.source === 'task') { setNotice('This is a task deadline. Edit it from Study Planner.'); return; } openExisting(info.event.extendedProps as CalendarEvent); }} eventDrop={moveOrResize} eventResize={moveOrResize} eventOverlap={(stillEvent, movingEvent) => { if (movingEvent && stillEvent.id !== movingEvent.id) setNotice('Scheduling conflict: overlapping events are shown together.'); return true; }} height="auto" /></div>
    {draft && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"><form onSubmit={save} className="glass-card w-full max-w-lg rounded-3xl p-6 border border-white/20 space-y-4"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">{draft.id ? 'Edit event' : 'New event'}</h2><button type="button" onClick={() => setDraft(null)} aria-label="Close"><X className="w-5 h-5 text-slate-400" /></button></div><input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Event title" className="w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder:text-slate-500" /><textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Description" className="w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder:text-slate-500" rows={3} /><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-xs text-slate-400">Start<input required type="datetime-local" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} className="mt-1 w-full rounded-xl glass-input px-3 py-2 text-sm text-white" /></label><label className="text-xs text-slate-400">End<input type="datetime-local" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} className="mt-1 w-full rounded-xl glass-input px-3 py-2 text-sm text-white" /></label></div><div className="grid grid-cols-2 gap-3"><label className="text-xs text-slate-400">Category<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as Draft['category'] })} className="mt-1 w-full rounded-xl glass-input px-3 py-2 text-sm text-white"><option>Academic</option><option>Personal</option><option>Focus</option><option>Deadline</option><option>Other</option></select></label><label className="text-xs text-slate-400">Colour<input type="color" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="mt-1 h-9 w-full rounded-xl bg-transparent" /></label></div><input value={draft.recurrence} onChange={(e) => setDraft({ ...draft, recurrence: e.target.value })} placeholder="Optional RRULE, e.g. FREQ=WEEKLY" className="w-full rounded-xl glass-input px-3 py-2.5 text-sm text-white placeholder:text-slate-500" /><div className="flex justify-between pt-2"><div>{draft.id && <button type="button" onClick={remove} className="flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300"><Trash2 className="w-3.5 h-3.5" /> Delete</button>}</div><div className="flex gap-2"><button type="button" onClick={() => setDraft(null)} className="rounded-xl bg-white/10 px-4 py-2 text-xs text-slate-300">Cancel</button><button type="submit" className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950">Save event</button></div></div></form></div>}
  </div>;
};
