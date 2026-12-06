import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Clock,
  Info,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { DisneyArea, DisneyPlanItem } from '../types/travel';
import {
  DISNEY_EXPERIENCE_LANDS,
  DISNEY_REMINDERS,
  DISNEY_SCHEDULE_FOOTNOTE,
  INITIAL_DISNEY_PLAN,
} from '../data/disneyParkPlan';

import { getParisNow } from '../utils/timeAndLinks';

interface DisneyParkPlannerProps {
  items: DisneyPlanItem[];
  onChangeItems: (next: DisneyPlanItem[]) => void;
}

type PlannerTab = 'schedule' | 'experiences' | 'notes';
type StatusFilter = 'all' | 'todo' | 'done';

const AREA_OPTIONS: DisneyArea[] = [
  'Fantasyland',
  'Principesse & Discoveryland',
  'Adventureland',
  'Disneyland illuminata',
  'Dopo il parco',
  'Extra',
];

function timeToSortMinutes(time: string): number {
  const [hStr, mStr] = time.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9999;
  // Treat 00:00–04:59 as end-of-night (after 23:59)
  const adjustedHour = h < 5 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

function sortItemsByTime(list: DisneyPlanItem[]): DisneyPlanItem[] {
  return [...list].sort((a, b) => timeToSortMinutes(a.time) - timeToSortMinutes(b.time));
}

export const DisneyParkPlanner: React.FC<DisneyParkPlannerProps> = ({
  items,
  onChangeItems,
}) => {
  const [tab, setTab] = useState<PlannerTab>('schedule');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [autoSortOnTimeEdit, setAutoSortOnTimeEdit] = useState(true);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [newTime, setNewTime] = useState('16:15');
  const [newTitle, setNewTitle] = useState('');
  const [newArea, setNewArea] = useState<DisneyArea>('Extra');
  const [newNote, setNewNote] = useState('');

  const [now, setNow] = useState(getParisNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(getParisNow()), 30000);
    return () => clearInterval(timer);
  }, []);
  const nextAttraction = items.find(item => !item.done && !item.isShow && (item.experienceLand || item.isCustom));
  const pendingShows = sortItemsByTime(items.filter(item => item.isShow && !item.done));
  const nextShow = pendingShows.find(item => item.timeConfirmed && item.time &&
    (now.dateStr !== '2026-12-08' || timeToSortMinutes(item.time) >= now.minutesSinceMidnight));
  const doneCount = useMemo(() => items.filter((i) => i.done).length, [items]);
  const experienceItems = useMemo(
    () => items.filter((i) => Boolean(i.experienceLand)),
    [items]
  );
  const experienceDoneCount = useMemo(
    () => experienceItems.filter((i) => i.done).length,
    [experienceItems]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'todo') return items.filter((i) => !i.done);
    if (filter === 'done') return items.filter((i) => i.done);
    return items;
  }, [items, filter]);

  const handleToggleDone = (id: string) => {
    onChangeItems(
      items.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleTimeChange = (id: string, nextTime: string) => {
    onChangeItems(
      items.map((item) => (item.id === id ? { ...item, time: nextTime, timeConfirmed: Boolean(nextTime) } : item))
    );
  };

  const handleTimeBlur = () => {
    if (autoSortOnTimeEdit) {
      onChangeItems(sortItemsByTime(items));
    }
  };

  const handleSortNow = () => {
    onChangeItems(sortItemsByTime(items));
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    onChangeItems(copy);
  };

  const handleOpenNote = (item: DisneyPlanItem) => {
    if (editingNoteId === item.id) {
      setEditingNoteId(null);
      return;
    }
    setEditingNoteId(item.id);
    setNoteDraft(item.note);
  };

  const handleSaveNote = (id: string) => {
    onChangeItems(
      items.map((item) =>
        item.id === id ? { ...item, note: noteDraft.trim() } : item
      )
    );
    setEditingNoteId(null);
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const created: DisneyPlanItem = {
      id: `dp-custom-${Date.now()}`,
      time: newTime || '12:00',
      title,
      area: newArea,
      done: false,
      note: newNote.trim(),
      isCustom: true,
    };
    const next = [...items, created];
    onChangeItems(autoSortOnTimeEdit ? sortItemsByTime(next) : next);
    setNewTitle('');
    setNewNote('');
    setShowAddForm(false);
  };

  const handleDeleteCustomItem = (id: string) => {
    onChangeItems(items.filter((i) => i.id !== id));
  };

  const handleResetPlan = () => {
    onChangeItems(INITIAL_DISNEY_PLAN.map((item) => ({ ...item })));
    setConfirmReset(false);
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-3">
      <section className="space-y-2 rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4">
        <h2 className="font-serif-editorial text-xl font-semibold">Adesso al parco</h2>
        {nextAttraction ? <div className="flex items-center justify-between gap-2">
          <p>Prossima attrazione · <strong>{nextAttraction.title}</strong></p>
          <button type="button" className="touch-target px-3 text-[#7A1E2E] font-semibold" onClick={() => handleToggleDone(nextAttraction.id)}>Fatta</button>
        </div> : <p>Attrazioni completate.</p>}
        <p className="text-sm">{nextShow ? 'Prossimo spettacolo · ' + nextShow.title + ' · ' + nextShow.time
          : 'Nessuno spettacolo in programma con un orario confermato da voi.'}</p>
        <details className="trip-disclosure">
          <summary>Orari degli spettacoli</summary>
          {pendingShows.map(show => <div key={show.id} className="flex flex-wrap items-center gap-2 py-1 text-sm">
            <label>{show.title} <input type="time" value={show.time} onChange={event => handleTimeChange(show.id, event.target.value)} /></label>
            <button type="button" disabled={!show.time} aria-pressed={Boolean(show.timeConfirmed)}
              className="touch-target text-[#7A1E2E]" onClick={() => onChangeItems(items.map(item =>
                item.id === show.id ? { ...item, timeConfirmed: !item.timeConfirmed } : item))}>
              {show.timeConfirmed ? 'Confermato ✓' : 'Conferma orario'}
            </button>
          </div>)}
        </details>
        <details className="trip-disclosure"><summary>Rientro in hotel</summary><p className="text-sm">{DISNEY_REMINDERS.find(note => note.startsWith('Rientro:'))}</p></details>
      </section>
      {/* Header & Progress */}
      <section className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#7A1E2E] font-semibold">
              Disneyland Park · Martedì 8 Dicembre 2026
            </p>
            <h2 className="font-serif-editorial text-xl font-semibold text-[#211B19]">
              La magia delle fiabe & delle luci
            </h2>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-[#EBF1EC] text-[#2F5239]">
              {doneCount}/{items.length} tappe
            </div>
            <div className="font-mono-tabular text-[11px] text-[#5C524D] mt-1">
              {experienceDoneCount}/{experienceItems.length} esperienze
            </div>
          </div>
        </div>

        {/* Progress bar for 26 experiences */}
        <div className="w-full h-2 rounded-full bg-[#F3ECE1] overflow-hidden">
          <div
            className="h-full bg-[#7A1E2E] transition-all duration-300"
            style={{
              width: `${
                experienceItems.length > 0
                  ? Math.round((experienceDoneCount / experienceItems.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        {/* Sub-navigation inside Disneyland Planner */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors ${
              tab === 'schedule'
                ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                : 'bg-[#FAF7F2] text-[#211B19] border-[#E5DCD0]'
            }`}
          >
            Itinerario ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('experiences')}
            className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors ${
              tab === 'experiences'
                ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                : 'bg-[#FAF7F2] text-[#211B19] border-[#E5DCD0]'
            }`}
          >
            {experienceItems.length} Esperienze
          </button>
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors ${
              tab === 'notes'
                ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                : 'bg-[#FAF7F2] text-[#211B19] border-[#E5DCD0]'
            }`}
          >
            Da ricordare
          </button>
        </div>
      </section>

      {tab === 'schedule' && (
        <>
          {/* Controls toolbar */}
          <section className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-3 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSortNow}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#4A6652] text-white text-xs font-semibold"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" /> Ordina per orario
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#7A1E2E] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Aggiungi
                </button>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E5DCD0] bg-[#FAF7F2] text-[#5C524D] text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Ripristina PDF
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetPlan}
                    className="px-2.5 py-1.5 rounded-xl bg-[#7A1E2E] text-white text-xs font-semibold"
                  >
                    Conferma reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1.5 rounded-xl border border-[#E5DCD0] text-xs font-semibold text-[#5C524D]"
                  >
                    Annulla
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5DCD0]/70">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'Tutte' },
                    { id: 'todo', label: 'Da fare' },
                    { id: 'done', label: 'Fatte' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      filter === f.id
                        ? 'bg-[#211B19] text-white border-[#211B19]'
                        : 'bg-[#FAF7F2] text-[#5C524D] border-[#E5DCD0]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5C524D] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSortOnTimeEdit}
                  onChange={(e) => setAutoSortOnTimeEdit(e.target.checked)}
                  className="accent-[#7A1E2E] rounded"
                />
                Auto-riordina al cambio orario
              </label>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddCustomItem}
                className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] p-3 space-y-2.5"
              >
                <div className="text-xs font-bold text-[#7A1E2E]">
                  Nuova tappa o attrazione
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-[#5C524D] space-y-1">
                    <span>Orario</span>
                    <input
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      required
                      className="w-full rounded-lg border border-[#E5DCD0] bg-white px-2.5 py-1.5 text-xs font-mono-tabular text-[#211B19]"
                    />
                  </label>
                  <label className="text-[11px] text-[#5C524D] space-y-1">
                    <span>Zona</span>
                    <select
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value as DisneyArea)}
                      className="w-full rounded-lg border border-[#E5DCD0] bg-white px-2 py-1.5 text-xs text-[#211B19]"
                    >
                      {AREA_OPTIONS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Nome attrazione, pausa o spettacolo..."
                  required
                  className="w-full rounded-lg border border-[#E5DCD0] bg-white px-2.5 py-2 text-xs text-[#211B19]"
                />
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Nota opzionale..."
                  className="w-full rounded-lg border border-[#E5DCD0] bg-white px-2.5 py-1.5 text-xs text-[#211B19]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#E5DCD0] text-xs font-semibold text-[#5C524D]"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-[#7A1E2E] text-white text-xs font-semibold"
                  >
                    Salva tappa
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Editable timed items list */}
          <div className="space-y-2">
            {visibleItems.length === 0 && (
              <div className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-6 text-center text-xs text-[#5C524D]">
                Nessuna tappa in questo filtro.
              </div>
            )}

            {visibleItems.map((item) => {
              const globalIdx = items.findIndex((x) => x.id === item.id);
              const isEditingNote = editingNoteId === item.id;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-3 shadow-sm transition-colors ${
                    item.done
                      ? 'bg-[#EBF1EC]/60 border-[#C7DACB]'
                      : item.isShow
                        ? 'bg-[#F6EEDB]/50 border-[#DFC99B]'
                        : 'bg-[#FFFDF9] border-[#E5DCD0]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Done checkbox */}
                    <button
                      type="button"
                      onClick={() => handleToggleDone(item.id)}
                      aria-label={
                        item.done
                          ? `Segna ${item.title} come da fare`
                          : `Segna ${item.title} come fatta`
                      }
                      className={`mt-0.5 w-7 h-7 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                        item.done
                          ? 'bg-[#4A6652] border-[#4A6652] text-white'
                          : 'bg-white border-[#C8BEB0] text-transparent hover:border-[#7A1E2E]'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Editable Time */}
                        <label className="inline-flex items-center gap-1 rounded-lg bg-[#FAF7F2] border border-[#E5DCD0] px-1.5 py-0.5">
                          <Clock className="w-3 h-3 text-[#7A1E2E]" />
                          <input
                            type="time"
                            value={item.time}
                            onChange={(e) => handleTimeChange(item.id, e.target.value)}
                            onBlur={handleTimeBlur}
                            aria-label={`Orario per ${item.title}`}
                            className="bg-transparent font-mono-tabular text-xs font-bold text-[#211B19] focus:outline-none"
                          />
                        </label>

                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[#5C524D]">
                          {item.area}
                        </span>

                        {item.badge && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.badge === 'APP'
                                ? 'bg-[#7A1E2E]/10 text-[#7A1E2E]'
                                : 'bg-[#F6EEDB] text-[#6E4F16]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}

                        {item.waitEstimate && (
                          <span className="font-mono-tabular text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E5DCD0] text-[#5C524D]">
                            {item.waitEstimate}
                          </span>
                        )}

                        {item.experienceLand && (
                          <span
                            title="Inclusa nelle 26 esperienze"
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#9A7432]"
                          >
                            <Star className="w-3 h-3 fill-[#DFC99B] text-[#9A7432]" />
                          </span>
                        )}
                      </div>

                      <h3
                        className={`text-sm font-semibold leading-snug ${
                          item.done
                            ? 'line-through text-[#5C524D]'
                            : 'text-[#211B19]'
                        }`}
                      >
                        {item.title}
                      </h3>

                      {/* Saved note preview */}
                      {item.note && !isEditingNote && (
                        <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] px-2.5 py-1.5 text-xs text-[#211B19]">
                          <span className="font-semibold text-[#7A1E2E]">Nota: </span>
                          {item.note}
                        </div>
                      )}

                      {/* Inline note editor */}
                      {isEditingNote && (
                        <div className="pt-1 space-y-1.5">
                          <textarea
                            rows={2}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Es. coda reale 20 min, foto riuscita, chiusura anticipata..."
                            className="w-full rounded-xl border border-[#DFC99B] bg-white px-2.5 py-1.5 text-xs text-[#211B19]"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="px-2.5 py-1 rounded-lg border border-[#E5DCD0] text-[11px] font-semibold text-[#5C524D]"
                            >
                              Chiudi
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveNote(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#7A1E2E] text-white text-[11px] font-semibold"
                            >
                              Salva nota
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right-side actions: Move up/down, Note, Delete */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMove(item.id, -1)}
                          disabled={globalIdx <= 0}
                          aria-label={`Sposta ${item.title} prima`}
                          className="w-7 h-7 rounded-lg border border-[#E5DCD0] bg-[#FAF7F2] flex items-center justify-center text-[#5C524D] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(item.id, 1)}
                          disabled={globalIdx === items.length - 1}
                          aria-label={`Sposta ${item.title} dopo`}
                          className="w-7 h-7 rounded-lg border border-[#E5DCD0] bg-[#FAF7F2] flex items-center justify-center text-[#5C524D] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenNote(item)}
                          aria-label={`Nota per ${item.title}`}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold ${
                            item.note
                              ? 'bg-[#F6EEDB] border-[#DFC99B] text-[#6E4F16]'
                              : 'bg-[#FAF7F2] border-[#E5DCD0] text-[#5C524D]'
                          }`}
                        >
                          <MessageSquarePlus className="w-3 h-3" />
                          {item.note ? 'Nota' : '+ Nota'}
                        </button>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomItem(item.id)}
                            aria-label={`Elimina ${item.title}`}
                            className="w-7 h-7 rounded-lg border border-[#E5DCD0] bg-[#FAF7F2] flex items-center justify-center text-[#7A1E2E]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {tab === 'experiences' && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-3.5 text-xs text-[#5C524D] flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#7A1E2E] shrink-0 mt-0.5" />
            <span>
              Checklist sincronizzata con l’itinerario orario: spuntando un’esperienza qui o nella timeline si aggiornano entrambe.
            </span>
          </div>

          {DISNEY_EXPERIENCE_LANDS.map((land) => {
            const landItems = experienceItems.filter(
              (i) => i.experienceLand === land
            );
            const landDone = landItems.filter((i) => i.done).length;
            return (
              <div
                key={land}
                className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-editorial text-lg font-semibold text-[#7A1E2E]">
                    {land}
                  </h3>
                  <span className="font-mono-tabular text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[#5C524D]">
                    {landDone}/{landItems.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {landItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleDone(item.id)}
                      className={`w-full text-left rounded-xl border px-3 py-2 flex items-start gap-2.5 transition-colors ${
                        item.done
                          ? 'bg-[#EBF1EC]/70 border-[#C7DACB]'
                          : 'bg-[#FAF7F2] border-[#E5DCD0]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center ${
                          item.done
                            ? 'bg-[#4A6652] border-[#4A6652] text-white'
                            : 'bg-white border-[#C8BEB0] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              item.done
                                ? 'line-through text-[#5C524D]'
                                : 'text-[#211B19]'
                            }`}
                          >
                            {item.experienceLabel || item.title}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#5C524D] shrink-0">
                            {item.time}
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-[11px] text-[#6E4F16] mt-0.5">
                            Nota: {item.note}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'notes' && (
        <section className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-[#7A1E2E]">
            <Info className="w-4 h-4 shrink-0" />
            <h3 className="font-serif-editorial text-lg font-semibold">
              Da ricordare (8 dicembre 2026)
            </h3>
          </div>
          <p className="rounded-xl bg-[#F6EEDB]/70 border border-[#DFC99B] p-3 text-xs text-[#211B19]">
            {DISNEY_SCHEDULE_FOOTNOTE}
          </p>
          <ul className="space-y-2 text-xs text-[#211B19]">
            {DISNEY_REMINDERS.map((rem, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] p-3 leading-relaxed"
              >
                {rem}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
