import React, { useEffect, useRef, useState } from 'react';
import { Ticket } from 'lucide-react';
import type { BookingRecord, DayPlan, TicketAttachment } from '../types/travel';
import { voucherTime } from '../utils/bookingTimes';
import { resolveActivityMinutes, parseTimeToMinutes } from '../utils/timeAndLinks';

interface Props {
  day: DayPlan;
  bookings: BookingRecord[];
  attachments: TicketAttachment[];
  manage: () => void;
}

export function DayTickets({ day, bookings, attachments, manage }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  const entries = bookings.filter(b => b.dayDate === day.date).map(booking => {
    const i = day.activities.findIndex(a => a.id === booking.activityId);
    const time = voucherTime(booking);
    const order = time ? parseTimeToMinutes(time) : i >= 0 ? resolveActivityMinutes(day.activities, i) : Infinity;
    return { booking, order };
  }).sort((a, b) => a.order - b.order).flatMap(({ booking }) =>
    attachments.filter(file => file.bookingId === booking.id)
      .sort((a, b) => a.addedAt.localeCompare(b.addedAt) || a.fileName.localeCompare(b.fileName))
      .map(file => ({ file, booking }))
  );
  const entry = entries[index];
  useEffect(() => {
    if (opened) dialog.current?.showModal();
  }, [opened]);
  return <>
    <button type="button" className="touch-target text-sm font-semibold text-[#7A1E2E] inline-flex items-center gap-2"
      onClick={() => { setIndex(0); setOpened(true); }}>
      <Ticket className="size-4" /> Biglietti del giorno ({entries.length})
    </button>
    {opened && <dialog ref={dialog} onClose={() => setOpened(false)} aria-label="Biglietti del giorno"
      className="m-auto w-[94vw] max-w-lg max-h-[92dvh] rounded-2xl p-4 backdrop:bg-black/50">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{entry?.booking.title ?? 'Biglietti del giorno'}</h2>
        <button className="touch-target" onClick={() => dialog.current?.close()}>Chiudi</button>
      </div>
      {entry ? <>
        <p className="mb-2 break-words text-sm">{entry.file.fileName} · {index + 1}/{entries.length}</p>
        {entry.file.mimeType.startsWith('image/')
          ? <img className="mx-auto max-h-[58dvh] object-contain" src={entry.file.dataUrl} alt={entry.file.fileName} />
          : <object type="application/pdf" data={entry.file.dataUrl} className="w-full h-[54dvh]">
              <p>Apri il documento con il lettore PDF del telefono.</p>
            </object>}
        <div className="flex items-center justify-between gap-2 pt-2 text-sm text-[#7A1E2E]">
          <button className="touch-target disabled:opacity-40" disabled={!index} onClick={() => setIndex(index - 1)}>Precedente</button>
          <a download={entry.file.fileName} href={entry.file.dataUrl}>Scarica</a>
          <button className="touch-target disabled:opacity-40" disabled={index + 1 >= entries.length} onClick={() => setIndex(index + 1)}>Successivo</button>
        </div>
      </> : <p className="py-2">Nessun biglietto allegato per il {day.date.slice(8)}/12.</p>}
      <button className="touch-target text-sm underline" onClick={manage}>Gestisci prenotazioni</button>
    </dialog>}
  </>;
}
