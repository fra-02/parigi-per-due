import { BookingRecord, DisneyPlanItem, StopCompletionState } from '../types/travel';
import { INITIAL_BOOKINGS } from './staticGuides';

/**
 * Mappa deterministica ID v1 -> ID v2 (data + luogo) per preservare
 * stati di completamento, preferiti e prenotazioni senza duplicazioni.
 */
export const V1_TO_V2_STOP_ID_MAP: Record<string, string> = {
  // Giorno 1 (2026-12-07)
  'd1-1': 'd1-s01',
  'd1-2': 'd1-s02',
  'd1-3': 'd1-s03',
  'd1-4': 'd1-s05',
  'd1-5': 'd1-s06',
  'd1-6': 'd1-s08',
  'd1-7': 'd1-s09',
  'd1-8': 'd1-s10',
  'd1-9': 'd1-s11',
  'd1-10': 'd1-s12',
  'd1-11': 'd1-s13',

  // Giorno 2 (2026-12-08)
  'd2-1': 'd2-s01',
  'd2-2': 'd2-s02',
  'd2-3': 'd2-s03',
  'd2-4': 'd2-s03',
  'd2-5': 'd2-s03',
  'd2-6': 'd2-s04',
  'd2-7': 'd2-s05',
  'd2-8': 'd2-s06',
  'd2-9': 'd2-s06',
  'd2-10': 'd2-s07',
  'd2-11': 'd2-s07',
  'd2-12': 'd2-s08',

  // Giorno 3 (2026-12-09)
  'd3-1': 'd3-s02',
  'd3-2': 'd3-s03',
  'd3-3': 'd3-s05',
  'd3-4': 'd3-s05',
  'd3-5': 'd3-s06',
  'd3-6': 'd3-s07',
  'd3-7': 'd3-s08',
  'd3-8': 'd3-s09',
  'd3-9': 'd3-s10',
  'd3-10': 'd3-s11',
  'd3-11': 'd3-s13',
  'd3-12': 'd3-s14',

  // Giorno 4 (2026-12-10)
  'd4-1': 'd4-s02',
  'd4-2': 'd4-s04',
  'd4-3': 'd4-s05',
  'd4-4': 'd4-s06',
  'd4-5': 'd4-s08',
  'd4-6': 'd4-s12',
  'd4-7': 'd4-s16',
  'd4-8': 'd4-s17',
  'd4-9': 'd4-s14',

  // Giorno 5 (2026-12-11)
  'd5-1': 'd5-s02',
  'd5-2': 'd5-s03',
  'd5-3': 'd5-s05',
  'd5-4': 'd5-s06',
  'd5-5': 'd5-s07',
  'd5-6': 'd5-s08',
  'd5-7': 'd5-s09',
  'd5-8': 'd5-s11',

  // Giorno 6 (2026-12-12)
  'd6-1': 'd6-s01',
  'd6-2': 'd6-s02',
  'd6-3': 'd6-s03',
  'd6-4': 'd6-s03',
  'd6-5': 'd6-s04',
  'd6-6': 'd6-s04',
  'd6-7': 'd6-s06',
  'd6-8': 'd6-s07',
  'd6-9': 'd6-s08',
};

export function migrateStopStates(
  prev: Record<string, StopCompletionState>
): Record<string, StopCompletionState> {
  const next: Record<string, StopCompletionState> = {};
  for (const [key, val] of Object.entries(prev)) {
    const mapped = V1_TO_V2_STOP_ID_MAP[key] ?? key;
    if (!next[mapped] || val === 'completed') {
      next[mapped] = val;
    }
  }
  return next;
}

export function migrateFavorites(prev: string[]): string[] {
  const set = new Set<string>();
  for (const id of prev) {
    set.add(V1_TO_V2_STOP_ID_MAP[id] ?? id);
  }
  return Array.from(set);
}

/**
 * Unisce le prenotazioni esistenti dell'utente (preservando allegati, importi pagati,
 * note e orari già confermati dall'utente) con le prenotazioni v2 (es. Peppe, Opéra, Jungle Palace).
 */
export function migrateBookings(prev: BookingRecord[]): BookingRecord[] {
  const byId = new Map<string, BookingRecord>();
  for (const b of prev) {
    byId.set(b.id, {
      ...b,
      activityId: b.activityId ? V1_TO_V2_STOP_ID_MAP[b.activityId] ?? b.activityId : b.activityId,
    });
  }

  for (const fresh of INITIAL_BOOKINGS) {
    const existing = byId.get(fresh.id);
    if (!existing) {
      byId.set(fresh.id, fresh);
    } else {
      // Preserve user edits (paidAmountEur, attachmentIds, custom confirmedTime, custom referenceNote)
      // Upgrade status from 'to_book' to 'booked_time_unknown'/'confirmed' for Opéra & Jungle Palace
      const upgradedStatus =
        existing.status === 'to_book' && fresh.status !== 'to_book'
          ? fresh.status
          : existing.status;
      byId.set(fresh.id, {
        ...existing,
        activityId: fresh.activityId ?? existing.activityId,
        status: upgradedStatus,
        confirmedTime: existing.confirmedTime ?? fresh.confirmedTime,
        referenceNote:
          existing.status === 'to_book' && fresh.status !== 'to_book'
            ? fresh.referenceNote
            : existing.referenceNote,
      });
    }
  }

  return Array.from(byId.values());
}

/**
 * Rimuove eventuali voci escluse (es. PhilharMagic / FilarMagica) dal piano Disney salvato,
 * preservando tutte le spunte e note personali dell'utente.
 */
export function migrateDisneyPlan(prev: DisneyPlanItem[]): DisneyPlanItem[] {
  return prev.filter(
    (item) =>
      item.id !== 'dp-16' &&
      !item.title.toLowerCase().includes('filarmagica') &&
      !item.title.toLowerCase().includes('philharmagic') &&
      !item.title.toLowerCase().includes('meet mickey') &&
      !item.title.toLowerCase().includes('railroad')
  );
}
