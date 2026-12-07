import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  Navigation,
  Wallet,
  Ticket,
  LocateFixed,
  AlertTriangle,
  WifiOff,
  Coffee,
  ChevronRight,
  ChevronDown,
  Home,
  FileDown,
} from 'lucide-react';
import {
  Activity,
  BookingRecord,
  Coordinates,
  DayPlan,
  StopCompletionState,
  TicketAttachment,
  WeatherMode,
} from '../types/travel';
import {
  computeFreeTimeSuggestions,
  getParisNow,
  resolveActivityMinutes,
} from '../utils/timeAndLinks';
import { fetchParisLiveWeather, LiveWeatherReport } from '../services/weatherService';

import { DayTickets } from './DayTickets';
import { OfflineStatus } from './OfflineStatus';

interface HomeViewProps {
  days: DayPlan[];
  stopStates: Record<string, StopCompletionState>;
  weatherByDay: Record<string, WeatherMode>;
  bookings: BookingRecord[];
  attachments: TicketAttachment[];
  actualSpentEur: number;
  residualEstimatedEur: number;
  onSetWeather: (date: string, mode: WeatherMode) => void;
  onSetCompletion: (id: string, state: StopCompletionState) => void;
  onGoToDay: (date: string, highlightId?: string) => void;
  onGoToSaved: (subTab?: 'bookings' | 'budget' | 'checklist' | 'diary' | 'emergency') => void;
  onOpenMuseumGuide: (museumId: 'orangerie' | 'orsay' | 'louvre' | 'monuments') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  days,
  stopStates,
  weatherByDay,
  bookings,
  attachments,
  actualSpentEur,
  residualEstimatedEur,
  onSetWeather,
  onSetCompletion,
  onGoToDay,
  onGoToSaved,
  onOpenMuseumGuide,
}) => {
  const [parisNow, setParisNow] = useState(() => getParisNow());
  const [liveWeather, setLiveWeather] = useState<LiveWeatherReport | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [freeMinutes, setFreeMinutes] = useState<15 | 30 | 60>(30);
  const [geoCoords, setGeoCoords] = useState<Coordinates | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [manualOriginId, setManualOriginId] = useState<string>('');

  useEffect(() => {
    const id = setInterval(() => setParisNow(getParisNow()), 30000);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      clearInterval(id);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setLiveWeather(null);
      return;
    }
    let mounted = true;
    fetchParisLiveWeather().then((w) => {
      if (mounted) setLiveWeather(w);
    });
    return () => {
      mounted = false;
    };
  }, [isOnline]);

  // Determine active trip day (or Day 1 before trip starts, Day 6 after)
  const activeDay = useMemo(() => {
    const exact = days.find((d) => d.date === parisNow.dateStr);
    if (exact) return exact;
    if (parisNow.dateStr < days[0].date) return days[0];
    return days[days.length - 1];
  }, [days, parisNow.dateStr]);

  const isDuringTrip = days.some((d) => d.date === parisNow.dateStr);
  const currentWeatherMode: WeatherMode = weatherByDay[activeDay.date] ?? 'dry';

  // Next pending stop in active day
  const nextStop: Activity | null = useMemo(() => {
    const pending = activeDay.activities.filter(
      (a) => (stopStates[a.id] ?? 'pending') === 'pending'
    );
    if (pending.length === 0) return null;
    if (!isDuringTrip) return pending[0];
    const upcoming = activeDay.activities.map((activity, index) => ({
      activity,
      start: resolveActivityMinutes(activeDay.activities, index),
    })).filter(({ activity, start }) =>
      (stopStates[activity.id] ?? 'pending') === 'pending' &&
      start + Math.max(15, activity.durationMinutes) >= parisNow.minutesSinceMidnight
    ).sort((a, b) => a.start - b.start);
    return upcoming[0]?.activity ?? null;
  }, [activeDay, stopStates, isDuringTrip, parisNow.minutesSinceMidnight]);

  const originCoords = useMemo(() => {
    if (geoCoords) return geoCoords;
    if (manualOriginId) {
      const found = activeDay.activities.find((a) => a.id === manualOriginId);
      if (found?.coordinates) return found.coordinates;
    }
    return nextStop?.coordinates ?? activeDay.activities[0]?.coordinates ?? null;
  }, [geoCoords, manualOriginId, activeDay, nextStop]);

  const freeTimeAnalysis = useMemo(() => {
    const baseMin = isDuringTrip ? parisNow.minutesSinceMidnight : 13 * 60;
    return computeFreeTimeSuggestions(
      activeDay.activities.filter((a) => (stopStates[a.id] ?? 'pending') === 'pending'),
      freeMinutes,
      baseMin,
      originCoords
    );
  }, [activeDay, stopStates, freeMinutes, isDuringTrip, parisNow.minutesSinceMidnight, originCoords]);

  const appointment = freeTimeAnalysis.nextBooking;
  const skipCandidate = appointment && activeDay.activities.slice(0, activeDay.activities.indexOf(appointment))
    .find(a => (a.isFlexibleSkip || a.status === 'optional') && (stopStates[a.id] ?? 'pending') === 'pending'
      && (a.status === 'optional' || a.status === 'planned')
      && ((currentWeatherMode !== 'dry' && a.weather !== 'indoor') ||
        (isDuringTrip && resolveActivityMinutes(activeDay.activities, activeDay.activities.indexOf(a)) < parisNow.minutesSinceMidnight)));

  const [lastAction, setLastAction] = useState<{ activity: Activity; state: 'completed' | 'skipped' } | null>(null);
  const markNextStop = (state: 'completed' | 'skipped') => {
    if (!nextStop) return;
    onSetCompletion(nextStop.id, state);
    setLastAction({ activity: nextStop, state });
  };

  const requestGeo = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Geolocalizzazione non supportata dal dispositivo.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setGeoError('Permesso posizione negato o non disponibile. Seleziona una tappa di partenza.');
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const nextBooking = nextStop ? bookings.find((booking) => booking.activityId === nextStop.id) : undefined;
  const nextTickets = attachments.filter((attachment) => attachment.bookingId === nextBooking?.id);

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary">7–12 dicembre 2026</p>
          <h1 className="mt-1 font-serif-editorial text-4xl font-semibold leading-none text-ink">
            Paris à deux
          </h1>
        </div>
        <div className="flex max-w-[42%] flex-col items-end gap-1 pt-1 text-right text-xs text-ink-muted">
          <span className="font-mono-tabular">Parigi · {parisNow.timeStr}</span>
          {liveWeather && <span>{liveWeather.temperatureC} °C · {liveWeather.descriptionIt}</span>}
          {!isOnline && (
            <span className="inline-flex items-center gap-1"><WifiOff className="size-3" /> Offline</span>
          )}
        </div>
      </header>

      <section className="rounded-3xl border border-divider bg-bg-card p-5 sm:p-6">
        <p className="text-xs font-semibold text-ink-muted">
          {isDuringTrip ? 'Oggi' : 'Itinerario'} · Giorno {activeDay.dayNumber} · {activeDay.date.slice(8)}/12
        </p>
        <h2 className="mt-1 text-sm font-bold text-primary">Prossima tappa</h2>

        {nextStop ? (
          <div className="mt-3">
            <p className="font-mono-tabular text-2xl font-semibold text-primary">{nextStop.time}</p>
            {nextStop.departureTime && <p className="text-sm">Partenza alle {nextStop.departureTime}</p>}
            {nextStop.arrivalTime && <p className="text-sm">Presentarsi alle {nextStop.arrivalTime}</p>}
            <h3 className="mt-1 font-serif-editorial text-3xl font-semibold leading-tight">{nextStop.name}</h3>
            <p className="mt-1 text-sm text-ink-muted">{nextStop.address}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
              <a
                href={nextStop.citymapper}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                <Navigation className="size-4" /> Indicazioni
              </a>
              <a
                href={nextStop.walking}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-target inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                A piedi
              </a>
            </div>

            <div className="mt-2 flex gap-2">
              <button type="button" className="touch-target rounded-xl border border-divider px-4 text-sm font-semibold text-sage" onClick={() => markNextStop('completed')}>Fatta</button>
              <button type="button" className="touch-target px-3 text-sm text-ink-muted underline" onClick={() => markNextStop('skipped')}>Salta</button>
            </div>

            {nextTickets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-4">
                {nextTickets.map((ticket, index) => (
                  <a
                    key={ticket.id}
                    href={ticket.dataUrl}
                    download={ticket.fileName}
                    title={ticket.fileName}
                    className="touch-target inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    <Ticket className="size-4" />
                    {nextTickets.length === 1 ? 'Biglietto' : 'Biglietto ' + (index + 1)}
                  </a>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">Nessuna prossima tappa in programma.</p>
        )}

        {lastAction && lastAction.activity.dayDate === activeDay.date && stopStates[lastAction.activity.id] === lastAction.state && (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-sage-soft px-3 text-sm">
            <span role="status">{lastAction.activity.name} · {lastAction.state === 'completed' ? 'completata' : 'saltata'}</span>
            <button type="button" className="touch-target font-semibold text-sage underline" onClick={() => {
              onSetCompletion(lastAction.activity.id, 'pending');
              setLastAction(null);
            }}>Annulla</button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onGoToDay(activeDay.date)}
          className="touch-target mt-3 flex w-full items-center justify-between border-t border-divider pt-2 text-left text-sm font-semibold text-primary"
        >
          Vedi la giornata <ChevronRight className="size-4" />
        </button>
      </section>

      <div className="flex flex-wrap gap-x-5 gap-y-1">
        <DayTickets day={activeDay} bookings={bookings} attachments={attachments} manage={() => onGoToSaved('bookings')} />
        <a
          href="https://citymapper.com/directions?endcoord=48.89191,2.34521&endname=H%C3%B4tel%20Les%20Jardins%20de%20Montmartre"
          target="_blank"
          rel="noopener noreferrer"
          className="touch-target inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:underline"
        >
          <Home className="size-4" /> Torna in hotel
        </a>
      </div>

      {appointment && (
        <div className="border-t border-divider pt-3 text-sm">
          <p>Prossimo appuntamento · <strong>{appointment.name}</strong> · {appointment.time}{appointment.timeStatus === 'indicative' && ' (indicativo)'}</p>
          {appointment.departureTime && <p>Partenza alle {appointment.departureTime}</p>}
          {appointment.arrivalTime && <p>Arrivo previsto alle {appointment.arrivalTime}</p>}
          {skipCandidate && <p className="mt-1">Puoi saltare {skipCandidate.name} e proseguire verso la prenotazione.</p>}
          <a className="touch-target inline-flex items-center text-primary underline" href={appointment.citymapper} target="_blank" rel="noreferrer">Indicazioni per l’appuntamento</a>
        </div>
      )}
      <OfflineStatus />

      <details className="trip-disclosure group">
        <summary>Guide e trasporti <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <a
            href="./guide/Paris_a_deux_trasporti_dettagliati.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-canvas border border-divider text-ink font-medium hover:bg-bg-muted"
          >
            <FileDown className="w-3 h-3 text-primary" /> PDF Trasporti
          </a>
          <button
            type="button"
            onClick={() => onOpenMuseumGuide('orangerie')}
            className="px-2.5 py-1 rounded-lg bg-canvas border border-divider text-ink font-medium hover:bg-bg-muted"
          >
            Orangerie
          </button>
          <button
            type="button"
            onClick={() => onOpenMuseumGuide('orsay')}
            className="px-2.5 py-1 rounded-lg bg-canvas border border-divider text-ink font-medium hover:bg-bg-muted"
          >
            Orsay
          </button>
          <button
            type="button"
            onClick={() => onOpenMuseumGuide('louvre')}
            className="px-2.5 py-1 rounded-lg bg-canvas border border-divider text-ink font-medium hover:bg-bg-muted"
          >
            Louvre
          </button>
        </div>
      </details>

      <details className="trip-disclosure group">
        <summary>Tempo libero <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Quanti minuti?
            </h2>
            <div className="flex gap-1.5">
              {([15, 30, 60] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setFreeMinutes(min)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                    freeMinutes === min
                      ? 'bg-primary text-white border-primary'
                      : 'bg-canvas text-ink border-divider'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          {/* Optional Geolocation or Manual Origin */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={requestGeo}
              className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-divider bg-canvas font-semibold text-ink"
            >
              <LocateFixed className="w-4 h-4 text-sage" />
              {geoCoords ? 'Posizione attiva' : 'Usa posizione (opzionale)'}
            </button>

            <select
              aria-label="Punto di partenza manuale"
              value={manualOriginId}
              onChange={(e) => {
                setManualOriginId(e.target.value);
                setGeoCoords(null);
              }}
              className="touch-target flex-1 min-w-[160px] rounded-xl border border-divider bg-canvas px-3 py-2 text-xs text-ink"
            >
              <option value="">Partenza: tappa corrente ({nextStop?.name ?? 'inizio'})</option>
              {activeDay.activities.map((a) => (
                <option key={a.id} value={a.id}>
                  Da: {a.name}
                </option>
              ))}
            </select>
          </div>

          {geoError && <p className="text-xs text-primary">{geoError}</p>}

          {freeTimeAnalysis.nextBooking && (
            <p className="text-xs text-ink-muted">
              Prossimo vincolo: <strong>{freeTimeAnalysis.nextBooking.name}</strong> alle{' '}
              <span className="font-mono-tabular">{freeTimeAnalysis.nextBooking.time}</span>.
            </p>
          )}

          {freeTimeAnalysis.recommendPause ? (
            <div className="rounded-xl bg-bg-muted p-3 flex items-start gap-2.5 text-xs text-ink">
              <Coffee className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Meglio una pausa al caldo!</strong> Nessuna sosta con tempi e percorso stimabili entro {freeMinutes} minuti.
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {freeTimeAnalysis.suggestions.slice(0, 3).map((s) => (
                <div
                  key={s.activity.id}
                  className="rounded-xl border border-divider bg-canvas p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-ink truncate">
                      {s.activity.name}
                    </div>
                    <div className="text-xs text-sage">{s.reason}</div>
                  </div>
                  <a
                    href={s.activity.walking}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="touch-target shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Vai
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </details>

      <details className="trip-disclosure group">
        <summary>Piano pioggia <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'dry', label: 'Asciutto' },
                { id: 'light_rain', label: 'Pioggia lieve' },
                { id: 'heavy_rain', label: 'Pioggia forte' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetWeather(activeDay.date, opt.id)}
                className={`touch-target rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                  currentWeatherMode === opt.id
                    ? 'bg-sage text-white border-sage'
                    : 'bg-canvas text-ink border-divider'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {currentWeatherMode !== 'dry' && (
            <div className="rounded-xl bg-mist border border-[#BCC7D2] p-3 text-xs text-ink space-y-1">
              <div className="font-semibold text-secondary">
                Piano alternativo ({currentWeatherMode === 'light_rain' ? 'pioggia lieve' : 'pioggia forte'}):
              </div>
              <p>{currentWeatherMode === 'light_rain' ? activeDay.rain.light : activeDay.rain.heavy}</p>
              <p className="text-xs text-ink-muted flex items-center gap-1 pt-1">
                <AlertTriangle className="w-3.5 h-3.5 text-secondary" />
                Le prenotazioni confermate non vengono spostate automaticamente.
              </p>
            </div>
          )}
        </div>
      </details>

      <button
        type="button"
        onClick={() => onGoToSaved('budget')}
        className="touch-target flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-divider py-2 text-left text-sm"
      >
        <span className="inline-flex items-center gap-2 font-semibold text-primary"><Wallet className="size-4" /> Budget</span>
        <span className="text-xs text-ink-muted">{actualSpentEur.toFixed(2)} € spesi · {residualEstimatedEur.toFixed(2)} € stimati</span>
      </button>
    </div>
  );
};
