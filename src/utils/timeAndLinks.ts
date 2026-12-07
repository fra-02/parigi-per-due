import { Activity, Coordinates } from '../types/travel';

export const PARIS_TIMEZONE = 'Europe/Paris';

export function getParisNow(): {
  dateStr: string;
  timeStr: string;
  minutesSinceMidnight: number;
  formattedDate: string;
} {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PARIS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: PARIS_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const y = dateParts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = dateParts.find((p) => p.type === 'month')?.value ?? '12';
  const d = dateParts.find((p) => p.type === 'day')?.value ?? '07';
  const hh = Number(timeParts.find((p) => p.type === 'hour')?.value ?? '09');
  const mm = Number(timeParts.find((p) => p.type === 'minute')?.value ?? '00');

  const formattedDate = new Intl.DateTimeFormat('it-IT', {
    timeZone: PARIS_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);

  return {
    dateStr: `${y}-${m}-${d}`,
    timeStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    minutesSinceMidnight: hh * 60 + mm,
    formattedDate,
  };
}

export function parseTimeToMinutes(time: string): number {
  const normalized = time.trim().toLowerCase();
  if (normalized.includes('mattina')) return 9 * 60 + 30;
  if (normalized.includes('pranzo')) return 12 * 60 + 30;
  if (normalized.includes('pomeriggio')) return 15 * 60;
  if (normalized.includes('sera')) return 19 * 60;
  if (normalized.includes('tardi')) return 22 * 60 + 30;

  const match = normalized.match(/(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Resolves an activity's approximate start time in minutes since midnight,
 * propagating previous stop's end time for relative labels ("Dopo", "↓").
 */
export function resolveActivityMinutes(activities: Activity[], index: number): number {
  let cursor = 8 * 60;
  for (let i = 0; i <= index && i < activities.length; i++) {
    const a = activities[i];
    const label = a.time.trim().toLowerCase();
    if (label === 'dopo' || label === '↓') {
      if (i === index) return cursor;
      cursor += Math.max(10, a.durationMinutes || 20);
    } else {
      const parsed = parseTimeToMinutes(a.time);
      const effective = parsed > 0 ? parsed : cursor;
      if (i === index) return effective;
      cursor = effective + Math.max(10, a.durationMinutes || 20);
    }
  }
  return cursor;
}

export function minutesToTimeStr(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function haversineMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function estimateWalkMinutes(meters: number): number {
  // ~70m/min conservative pace in winter / sightseeing
  return Math.max(1, Math.round(meters / 70));
}

export function formatDistanceLabel(meters: number | null): string {
  if (meters === null) return 'Distanza indicativa';
  if (meters < 1000) return `${meters} m (~${estimateWalkMinutes(meters)} min a piedi)`;
  return `${(meters / 1000).toFixed(1)} km (~${estimateWalkMinutes(meters)} min a piedi)`;
}

export function buildMapsSearchUrl(name: string, address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`;
}

export function buildMapsWalkingUrl(
  name: string,
  address: string,
  coords?: Coordinates | null
): string {
  const dest = coords ? `${coords.lat},${coords.lon}` : `${name} ${address}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=walking`;
}

export function buildMapsTransitUrl(
  name: string,
  address: string,
  coords?: Coordinates | null
): string {
  const dest = coords ? `${coords.lat},${coords.lon}` : `${name} ${address}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=transit`;
}

export function buildCitymapperUrl(
  name: string,
  address: string,
  coords?: Coordinates | null
): string {
  if (coords) {
    return `https://citymapper.com/directions?endcoord=${coords.lat},${coords.lon}&endname=${encodeURIComponent(name)}`;
  }
  return buildMapsTransitUrl(name, address, null);
}

export interface FreeTimeSuggestion {
  activity: Activity;
  walkMinutes: number;
  totalNeededMinutes: number;
  fitsBeforeNextBooking: boolean;
  reason: string;
}

/**
 * Suggests activities that fit in `availableMinutes` (15/30/60)
 * ensuring duration + walking + 10 min safety margin fits before the next confirmed/booked stop.
 */
export function computeFreeTimeSuggestions(
  dayActivities: Activity[],
  availableMinutes: number,
  currentMinutes: number,
  originCoords: Coordinates | null
): {
  nextBooking: Activity | null;
  minutesToNextBooking: number | null;
  suggestions: FreeTimeSuggestion[];
  recommendPause: boolean;
} {
  const margin = 10;
  const deadline = (a: Activity) => parseTimeToMinutes(a.arrivalTime ?? a.time);
  const upcomingBookings = dayActivities.filter(a =>
    (a.status === 'confirmed' || a.status === 'booked_time_unknown') &&
    /^\d{2}:\d{2}/.test(a.time) && parseTimeToMinutes(a.time) >= currentMinutes
  ).sort((a, b) => deadline(a) - deadline(b));
  const nextBooking = upcomingBookings[0] ?? null;
  const minutesToNextBooking = nextBooking ? Math.max(0, deadline(nextBooking) - currentMinutes) : null;

  const effectiveBudget =
    minutesToNextBooking !== null
      ? Math.min(availableMinutes, minutesToNextBooking)
      : availableMinutes;

  const candidates = dayActivities.filter(
    (a) => (a.status === 'optional' || a.status === 'planned') && a.category !== 'trasporto' && a.durationMinutes > 0
  );

  const suggestions: FreeTimeSuggestion[] = [];
  const walkingTime = (from: Coordinates, to: Coordinates) =>
    estimateWalkMinutes(haversineMeters(from, to) * 1.3);
  for (const act of candidates) {
    if (!originCoords || !act.coordinates || (nextBooking && !nextBooking.coordinates)) continue;
    const walkMinutes = walkingTime(originCoords, act.coordinates);
    const onward = nextBooking?.coordinates ? walkingTime(act.coordinates, nextBooking.coordinates) : 0;
    const needed = act.durationMinutes + walkMinutes + onward + margin;
    if (needed <= effectiveBudget) {
      suggestions.push({
        activity: act,
        walkMinutes,
        totalNeededMinutes: needed,
        fitsBeforeNextBooking: true,
        reason: `${act.durationMinutes} min visita + ~${walkMinutes} min per arrivare${nextBooking ? ` + ~${onward} min verso la prenotazione` : ''} + ${margin} min margine`,
      });
    }
  }

  return {
    nextBooking,
    minutesToNextBooking,
    suggestions,
    recommendPause: suggestions.length === 0,
  };
}

export function tripDateAtParis(days: readonly { date: string }[], today = getParisNow().dateStr): string {
  return days.find(day => day.date >= today)?.date ?? days[days.length - 1].date;
}
