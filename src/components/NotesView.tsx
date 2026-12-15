import React, { useState } from 'react';
import { FileText, Plus, Trash2, Save, Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Heading2, Grid3X3 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Note } from '../db/db.ts';
import { saveNote, deleteNote } from '../db/dbService.ts';

export const NotesView: React.FC = () => {
  const notes = useLiveQuery(() => db.notes.toArray(), []) || [];

  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('General');
  const [editContent, setEditContent] = useState('');
  const [graphMode, setGraphMode] = useState(false);

  // Active note is either the selected one or first in list
  const activeNote: Note | undefined = notes.find((n) => n.id === selectedNoteId) || notes[0];

  const handleStartEdit = (note?: Note) => {
    if (note) {
      setSelectedNoteId(note.id || null);
      setEditTitle(note.title);
      setEditCategory(note.category);
      setEditContent(note.content);
    } else {
      setSelectedNoteId(null);
      setEditTitle('');
      setEditCategory('General');
      setEditContent('');
    }
    setGraphMode(false);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;

    const newId = await saveNote({
      id: selectedNoteId || undefined,
      title: editTitle.trim(),
      category: editCategory,
      content: editContent.trim(),
    });

    setSelectedNoteId(newId);
    setIsEditing(false);
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    await deleteNote(id);
    if (selectedNoteId === id) {
      setSelectedNoteId(null);
    }
    setIsEditing(false);
  };

  const formatContent = (command: string, value?: string) => {
    const editor = document.getElementById('note-editor');
    if (!editor) return;
    editor.focus();
    document.execCommand(command, false, value);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 max-w-[1280px] mx-auto w-full px-6 md:px-10 py-10 space-y-9">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white font-['Plus_Jakarta_Sans']">
            Course Notes
          </h1>
          <p className="text-base md:text-lg text-slate-300 mt-2">
            Lecture notes, formulas & lab observations (IndexedDB Persisted)
          </p>
        </div>

        <button
          onClick={() => handleStartEdit()}
          type="button"
          className="flex items-center gap-2 px-7 py-3 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-base transition-colors shadow-lg shadow-cyan-500/10"
        >
          <Plus className="w-5 h-5" />
          <span>New Note</span>
        </button>
      </div>

      {/* Editor Modal / Panel if isEditing */}
      {isEditing && (
        <form onSubmit={handleSave} className="glass-card rounded-[2rem] p-7 md:p-9 border border-white/10 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-white">
              {selectedNoteId ? 'Edit Note' : 'Create New Note'}
            </h3>
            <button type="button" onClick={() => setIsEditing(false)} className="text-base text-slate-400 hover:text-white">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Note title (e.g. DLMS Circuit Logic Analysis)"
              className="px-6 py-4 text-base rounded-2xl glass-input text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              autoFocus
              required
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl">
            <div className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-[#182235] px-3 py-2 text-slate-300">
              <button type="button" onClick={() => formatContent('bold')} aria-label="Bold" className="toolbar-button"><Bold /></button>
              <button type="button" onClick={() => formatContent('italic')} aria-label="Italic" className="toolbar-button"><Italic /></button>
              <button type="button" onClick={() => formatContent('underline')} aria-label="Underline" className="toolbar-button"><Underline /></button>
              <span className="mx-1 h-6 w-px bg-white/10" />
              <button type="button" onClick={() => formatContent('formatBlock', 'h2')} aria-label="Heading" className="toolbar-button"><Heading2 /></button>
              <button type="button" onClick={() => formatContent('insertUnorderedList')} aria-label="Bulleted list" className="toolbar-button"><List /></button>
              <button type="button" onClick={() => formatContent('insertOrderedList')} aria-label="Numbered list" className="toolbar-button"><ListOrdered /></button>
              <span className="mx-1 h-6 w-px bg-white/10" />
              <button type="button" onClick={() => formatContent('justifyLeft')} aria-label="Align left" className="toolbar-button"><AlignLeft /></button>
              <button type="button" onClick={() => formatContent('justifyCenter')} aria-label="Align center" className="toolbar-button"><AlignCenter /></button>
              <button type="button" onClick={() => formatContent('justifyRight')} aria-label="Align right" className="toolbar-button"><AlignRight /></button>
              <button type="button" onClick={() => setGraphMode((enabled) => !enabled)} aria-label="Toggle graph paper" aria-pressed={graphMode} className={`toolbar-button ${graphMode ? 'toolbar-button-active' : ''}`}><Grid3X3 /></button>
              <select aria-label="Text style" defaultValue="p" onChange={(e) => formatContent('formatBlock', e.target.value)} className="ml-auto rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-slate-300 outline-none">
                <option value="p">Normal</option>
                <option value="h2">Heading</option>
                <option value="blockquote">Quote</option>
              </select>
            </div>
            <div
              id="note-editor"
              className={`note-editor min-h-[360px] whitespace-pre-wrap bg-[#f8fafc] px-8 py-7 text-base leading-8 text-slate-800 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] ${graphMode ? 'note-editor-graph' : ''}`}
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Write your observation notes, key equations, and formulas..."
              onInput={(e) => setEditContent(e.currentTarget.innerText)}
            >
              {editContent}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 text-base"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-base flex items-center gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save to IndexedDB</span>
            </button>
          </div>
        </form>
      )}

      {notes.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center border border-white/10">
          <FileText className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">No Notes in Local Database</p>
          <p className="text-xs text-slate-400 mt-1">Click "New Note" to create your first lecture or lab note.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Notes list */}
          <div className="space-y-3">
            {notes.map((note) => (
              <button
                key={note.id}
                onClick={() => {
                  setSelectedNoteId(note.id || null);
                  setIsEditing(false);
                }}
                type="button"
                className={`w-full text-left p-4 rounded-3xl transition-all border ${
                  activeNote?.id === note.id
                    ? 'glass-card border-cyan-400/40 bg-white/[0.12] shadow-xl'
                    : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 font-mono">
                  <span className="text-cyan-300 font-semibold">{note.category}</span>
                  <span className="text-[10px]">{note.updatedAt?.slice(0, 10)}</span>
                </div>
                <h4 className="text-sm font-bold text-white leading-snug break-words">{note.title}</h4>
                <p className="text-xs text-slate-300 line-clamp-2 mt-2 leading-relaxed break-words">
                  {note.content}
                </p>
              </button>
            ))}
          </div>

          {/* Note View / Detail Container */}
          {activeNote && (
            <div className="md:col-span-2 glass-card rounded-3xl p-6 sm:p-8 border border-white/20 flex flex-col justify-between min-h-[360px]">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/10 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      {activeNote.category}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">{activeNote.updatedAt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEdit(activeNote)}
                      type="button"
                      className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(activeNote.id)}
                      type="button"
                      className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-colors"
                      title="Delete Note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-white mt-4 break-words">
                  {activeNote.title}
                </h2>

                <div className="mt-6 space-y-4 text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-wrap break-words">
                  {activeNote.content}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex justify-between items-center text-xs text-slate-400">
                <span>Note #{activeNote.id}</span>
                <span className="text-cyan-300 font-medium">Local IndexedDB Notebook</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
