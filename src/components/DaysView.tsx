import React, { useState } from 'react';
import {
  TrainFront,
  ChevronDown,
  Utensils,
  AlertTriangle,
  Castle,
  BookOpen,
  Navigation,
  ExternalLink,
  Landmark,
  Home,
  Search,
  Sun,
  Coffee,
  Sunset,
  Moon,
  FileDown,
} from 'lucide-react';
import {
  DayPeriod,
  DayPlan,
  DisneyPlanItem,
  RestaurantCard,
  StopCompletionState,
  WeatherMode,
} from '../types/travel';
import { StopDetailCard } from './StopDetailCard';
import { TransferCard } from './TransferCard';
import { DisneyParkPlanner } from './DisneyParkPlanner';
import { DISNEY_SPECIAL_GUIDE, MENU_TRANSLATIONS } from '../data/staticGuides';

const PERIOD_META: Record<DayPeriod, { label: string; icon: React.FC<{ className?: string }> }> = {
  mattina: { label: 'Mattina', icon: Sun },
  pranzo: { label: 'Pranzo', icon: Coffee },
  pomeriggio: { label: 'Pomeriggio', icon: Sunset },
  sera: { label: 'Sera', icon: Moon },
};

const HOTEL_RETURN_URL =
  'https://citymapper.com/directions?endcoord=48.89191,2.34521&endname=H%C3%B4tel%20Les%20Jardins%20de%20Montmartre';

interface DaysViewProps {
  days: DayPlan[];
  restaurants: RestaurantCard[];
  selectedDate: string;
  highlightStopId?: string | null;
  stopStates: Record<string, StopCompletionState>;
  favorites: string[];
  weatherByDay: Record<string, WeatherMode>;
  recoveryFlags: { eiffelFriday: boolean; montmartreSaturday: boolean };
  onSelectDate: (date: string) => void;
  onSetCompletion: (id: string, state: StopCompletionState) => void;
  onToggleFavorite: (id: string) => void;
  onSetWeather: (date: string, mode: WeatherMode) => void;
  onToggleRecovery: (key: 'eiffelFriday' | 'montmartreSaturday') => void;
  onOpenMuseumGuide: (museumId: 'orangerie' | 'orsay' | 'louvre' | 'monuments') => void;
  disneyPlan: DisneyPlanItem[];
  onUpdateDisneyPlan: (next: DisneyPlanItem[]) => void;
}

export const DaysView: React.FC<DaysViewProps> = ({
  days,
  restaurants,
  selectedDate,
  highlightStopId,
  stopStates,
  favorites,
  weatherByDay,
  recoveryFlags,
  onSelectDate,
  onSetCompletion,
  onToggleFavorite,
  onSetWeather,
  onToggleRecovery,
  onOpenMuseumGuide,
  disneyPlan,
  onUpdateDisneyPlan,
}) => {
  const [subMode, setSubMode] = useState<'timeline' | 'food' | 'disney_planner'>('timeline');
  const [showTranslations, setShowTranslations] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const day = days.find((d) => d.date === selectedDate) ?? days[0];
  const weatherMode: WeatherMode = weatherByDay[day.date] ?? 'dry';
  const dayRestaurants = restaurants.filter((r) => r.dayDates.includes(day.date));
  const isDisneyDay = day.date === '2026-12-08';
  const effectiveSubMode =
    !isDisneyDay && subMode === 'disney_planner' ? 'timeline' : subMode;

  const search = searchQuery.trim().toLowerCase();
  const visibleActivities = day.activities.filter((activity) =>
    !search || [activity.name, activity.description, activity.address].some((value) =>
      value.toLowerCase().includes(search)
    )
  );

  const completedCount = day.activities.filter(
    (a) => stopStates[a.id] === 'completed'
  ).length;

  return (
    <div className="space-y-4">
      {/* Day Selector Pills */}
      <div className="grid grid-cols-6 gap-1" role="group" aria-label="Giorni del viaggio">
        {days.map((d) => {
          const active = d.date === day.date;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => {
                onSelectDate(d.date);
                setSearchQuery('');
              }}
              aria-pressed={active}
              aria-label={d.date.slice(8) + ' dicembre'}
              className={`min-h-11 rounded-xl border px-1 text-center transition-colors ${
                active
                  ? 'bg-[#7A1E2E] text-white border-[#7A1E2E] shadow-sm'
                  : 'bg-[#FFFDF9] text-[#211B19] border-[#E5DCD0]'
              }`}
            >
              <div className="text-[11px] font-mono-tabular opacity-85">
                {d.date.slice(8)}/12
              </div>
            </button>
          );
        })}
      </div>

      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#7A1E2E]">{day.subtitle}</p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-semibold leading-tight">{day.title}</h1>
        </div>
        <span className="shrink-0 pt-1 text-xs text-[#5C524D]">{completedCount}/{day.activities.length} fatte</span>
      </header>

      <div className="flex flex-wrap gap-x-4 border-b border-[#E5DCD0]" role="group" aria-label="Viste della giornata">
        <button
          type="button"
          onClick={() => setSubMode('timeline')}
          aria-pressed={effectiveSubMode === 'timeline'}
          className="trip-view-tab"
        >
          Itinerario
        </button>
        {isDisneyDay && (
          <button
            type="button"
            onClick={() => setSubMode('disney_planner')}
            aria-pressed={effectiveSubMode === 'disney_planner'}
            className="trip-view-tab"
          >
            <Castle className="size-4" /> Piano parco
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubMode('food')}
          aria-pressed={effectiveSubMode === 'food'}
          className="trip-view-tab"
        >
          <Utensils className="size-4" /> Dove mangiare
        </button>
      </div>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <details key={day.date + '-info'} className="trip-disclosure group">
          <summary>Info e trasporti <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
          <div className="space-y-3 pb-2">
            {day.notes?.length ? (
              <ul className="list-disc space-y-1 pl-5 text-xs text-[#5C524D]">
                {day.notes.map((note) => <li key={note}>{note}</li>)}
              </ul>
            ) : null}

            {/* Transport summary */}
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] p-3 text-xs text-[#211B19] flex items-start gap-2">
              <TrainFront className="w-4 h-4 text-[#4A6652] shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold text-[#4A6652]">Metro & RER: </span>
                {day.transport}
              </div>
            </div>

            {/* Meals summary + Quick Hotel Return + PDF & Museum Guides */}
            {day.meals && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] px-2.5 py-1.5">
                  <span className="font-bold text-[#7A1E2E] mr-1.5 sm:block">Pranzo:</span>
                  <span className="text-[#211B19]">{day.meals.lunch}</span>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] px-2.5 py-1.5">
                  <span className="font-bold text-[#7A1E2E] mr-1.5 sm:block">Cena:</span>
                  <span className="text-[#211B19]">{day.meals.dinner}</span>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] px-2.5 py-1.5">
                  <span className="font-bold text-[#4A6652] mr-1.5 sm:block">Merenda:</span>
                  <span className="text-[#211B19]">{day.meals.snack}</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <a
                href={HOTEL_RETURN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F6EEDB] border border-[#DFC99B] text-[#6E4F16] text-xs font-semibold hover:bg-[#EFE2C6]"
              >
                <Home className="w-3.5 h-3.5" /> Torna in hotel (131 Rue Ordener)
              </a>
              <a
                href="./guide/Paris_a_deux_trasporti_dettagliati.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] text-[#211B19] text-xs font-semibold hover:bg-[#F3ECE1]"
              >
                <FileDown className="w-3.5 h-3.5 text-[#7A1E2E]" /> PDF Trasporti
              </a>
              {(day.date === '2026-12-09' || day.date === '2026-12-10' || day.date === '2026-12-11') && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMuseumGuide(
                      day.date === '2026-12-10'
                        ? 'orangerie'
                        : day.date === '2026-12-11'
                        ? 'louvre'
                        : 'monuments'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#211B19] text-white text-xs font-semibold hover:opacity-90"
                >
                  <Landmark className="w-3.5 h-3.5 text-[#F6EEDB]" /> Guide Musei & PDF
                </button>
              )}
            </div>
          </div>
        </details>

        <details key={day.date + '-rain'} className="trip-disclosure group">
          <summary>Piano pioggia <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
          <div className="space-y-3 pb-2">
            {/* Manual weather selector */}
            <div className="space-y-2">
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
                    onClick={() => onSetWeather(day.date, opt.id)}
                    className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors ${
                      weatherMode === opt.id
                        ? 'bg-[#4A6652] text-white border-[#4A6652]'
                        : 'bg-[#FAF7F2] text-[#211B19] border-[#E5DCD0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {weatherMode !== 'dry' && (
                <div className="rounded-xl bg-[#F6EEDB] border border-[#DFC99B] p-3 text-xs text-[#211B19] space-y-1">
                  <div className="font-semibold text-[#6E4F16]">
                    Piano {weatherMode === 'light_rain' ? 'pioggia lieve' : 'pioggia forte'}:
                  </div>
                  <p>{weatherMode === 'light_rain' ? day.rain.light : day.rain.heavy}</p>
                  <p className="text-[11px] text-[#5C524D] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#9A7432]" />
                    Le prenotazioni confermate restano invariate.
                  </p>
                </div>
              )}
            </div>

            {/* Recovery proposals with conflict warnings */}
            {(day.date === '2026-12-10' || day.date === '2026-12-11') && (
              <div className="rounded-xl border border-[#DFC99B] bg-[#FAF7F2] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#7A1E2E]">
                    Proposta recupero Torre Eiffel (venerdì 11/12 ore 18:00)
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleRecovery('eiffelFriday')}
                    className={`px-2.5 py-1 rounded-lg font-semibold border ${
                      recoveryFlags.eiffelFriday
                        ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                        : 'bg-white text-[#7A1E2E] border-[#7A1E2E]'
                    }`}
                  >
                    {recoveryFlags.eiffelFriday ? 'Attiva' : 'Valuta'}
                  </button>
                </div>
                <p className="text-[#5C524D]">
                  Avviso conflitti: richiede di tagliare Printemps Haussmann (18:00) e ridurre il tempo libero prima del trasferimento delle 20:45 per Jungle Palace (21:30).
                </p>
              </div>
            )}

            {(day.date === '2026-12-07' || day.date === '2026-12-12') && (
              <div className="rounded-xl border border-[#DFC99B] bg-[#FAF7F2] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#7A1E2E]">
                    Proposta recupero Montmartre (sabato 12/12 mattina)
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleRecovery('montmartreSaturday')}
                    className={`px-2.5 py-1 rounded-lg font-semibold border ${
                      recoveryFlags.montmartreSaturday
                        ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                        : 'bg-white text-[#7A1E2E] border-[#7A1E2E]'
                    }`}
                  >
                    {recoveryFlags.montmartreSaturday ? 'Attiva' : 'Valuta'}
                  </button>
                </div>
                <p className="text-[#5C524D]">
                  Avviso conflitti: recupero bagagli in hotel tassativo entro le 11:40 per prendere la Metro 12 + 14 verso Orly (volo 16:40).
                </p>
              </div>
            )}
          </div>
        </details>
      </div>

      {/* Timeline, Disney Park Planner, or Restaurants */}
      {effectiveSubMode === 'disney_planner' && isDisneyDay ? (
        <div className="space-y-3">
          <details className="trip-disclosure group">
            <summary>Strategia e orari del parco <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
            <div className="space-y-2 pb-3">
              <p className="text-xs text-[#211B19] font-medium">
                {DISNEY_SPECIAL_GUIDE.seasonName} · Parco: {DISNEY_SPECIAL_GUIDE.parkHoursDec8} · LEGO Store: {DISNEY_SPECIAL_GUIDE.legoStoreHours}
              </p>
              <ul className="space-y-1 text-xs text-[#211B19]">
                {DISNEY_SPECIAL_GUIDE.strategy.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
              <p className="text-[11px] text-[#5C524D] bg-white/70 rounded-xl p-2.5 border border-[#E5D5B2]">
                <strong>Rientro RER A:</strong> {DISNEY_SPECIAL_GUIDE.rerReturnNote}
              </p>
            </div>
          </details>
          <DisneyParkPlanner items={disneyPlan} onChangeItems={onUpdateDisneyPlan} />
        </div>
      ) : effectiveSubMode === 'timeline' ? (
        <div className="space-y-3">
          {/* Quick filter inside day */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#5C524D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cerca nella giornata"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca una tappa"
              className="min-h-11 w-full rounded-xl bg-[#FFFDF9] border border-[#E5DCD0] pl-9 pr-3 py-2 text-base text-[#211B19] placeholder:text-[#5C524D]/70 sm:text-sm"
            />
          </div>

          {visibleActivities.length === 0 && (
            <p className="py-2 text-sm text-[#5C524D]">Nessuna tappa corrisponde alla ricerca.</p>
          )}

          {visibleActivities.map((act, idx, arr) => {
              const prevPeriod = idx > 0 ? arr[idx - 1].period : null;
              const showPeriodHeader = act.period && act.period !== prevPeriod;
              const periodInfo = act.period ? PERIOD_META[act.period] : null;
              const PeriodIcon = periodInfo?.icon;

              return (
                <React.Fragment key={act.id}>
                  {showPeriodHeader && periodInfo && PeriodIcon && (
                    <div className="pt-2 pb-0.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#7A1E2E]">
                        <PeriodIcon className="w-3.5 h-3.5" />
                        {periodInfo.label}
                      </span>
                      <div className="flex-1 h-px bg-[#E5DCD0]" />
                    </div>
                  )}

                  {act.transferFromPrev && (
                    <TransferCard
                      transfer={act.transferFromPrev}
                      destinationName={act.name}
                    />
                  )}

                  <StopDetailCard
                    activity={act}
                    completionState={stopStates[act.id] ?? 'pending'}
                    isFavorite={favorites.includes(act.id)}
                    weatherMode={weatherMode}
                    onSetCompletion={onSetCompletion}
                    onToggleFavorite={onToggleFavorite}
                    onOpenMuseumGuide={onOpenMuseumGuide}
                    defaultExpanded={highlightStopId === act.id}
                  />
                </React.Fragment>
              );
            })}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Quick French Menu Translator */}
          <div className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 shadow-sm">
            <button
              type="button"
              onClick={() => setShowTranslations((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A1E2E] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> Dizionario rapido menù (FR → IT) · Analcolico
              </span>
              <span className="text-xs font-semibold text-[#4A6652]">
                {showTranslations ? 'Nascondi' : 'Apri'}
              </span>
            </button>
            {showTranslations && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {MENU_TRANSLATIONS.map((t) => (
                  <div
                    key={t.fr}
                    className="flex justify-between gap-2 rounded-lg bg-[#FAF7F2] px-2.5 py-1.5 border border-[#E5DCD0]"
                  >
                    <span className="font-semibold text-[#7A1E2E]">{t.fr}</span>
                    <span className="text-[#211B19] text-right">{t.it}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Day Food Ideas from JSON */}
          <div className="rounded-2xl bg-[#F3ECE1]/70 border border-[#E5DCD0] p-4 text-xs space-y-1">
            <div className="font-bold uppercase tracking-wider text-[#7A1E2E] mb-1">
              Stime gastronomia del giorno (per due salvo diversa indicazione)
            </div>
            {day.foodIdeas.map((idea, idx) => (
              <div key={idx} className="text-[#211B19]">
                • {idea}
              </div>
            ))}
          </div>

          {/* Separate Restaurant Cards */}
          {dayRestaurants.map((rest) => {
            const img = rest.photo.localPath || rest.photo.url;
            const isPrimary =
              rest.id === 'rest-kfc-pigalle' ||
              rest.id === 'rest-mcdonalds-disney' ||
              rest.id === 'rest-peppe-etienne-marcel' ||
              rest.id === 'rest-creperie-francaise' ||
              rest.id === 'rest-jungle-palace';
            return (
              <article
                key={rest.id}
                className={`rounded-2xl border overflow-hidden shadow-sm ${
                  isPrimary
                    ? 'bg-[#FFFDF9] border-[#7A1E2E]/40'
                    : 'bg-[#FAF7F2] border-[#E5DCD0]'
                }`}
              >
                <div className="px-4 pt-3 flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      isPrimary
                        ? 'bg-[#EBF1EC] text-[#2F5239] border-[#BBD0C0]'
                        : 'bg-[#F3ECE1] text-[#5C524D] border-[#DDD1C2]'
                    }`}
                  >
                    {isPrimary ? 'Scelta del giorno / Prenotata' : 'Alternativa facoltativa'}
                  </span>
                </div>
                {img && (
                  <figure className="bg-[#F3ECE1] mt-2">
                    <img
                      src={img}
                      alt={rest.name}
                      loading="lazy"
                      className="w-full h-40 object-cover"
                    />
                    <figcaption className="px-3 py-1 text-[10px] text-[#5C524D] bg-[#FAF7F2]">
                      {rest.photo.caption || 'Foto illustrativa'} ·{' '}
                      {rest.photo.author || 'Wikimedia Commons'} ({rest.photo.license || 'CC'})
                    </figcaption>
                  </figure>
                )}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif-editorial text-xl font-semibold text-[#211B19]">
                        {rest.name}
                      </h3>
                      <p className="text-xs text-[#5C524D]">
                        {rest.cuisine} · {rest.address}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-[#F6EEDB] text-[#6E4F16] shrink-0">
                      {rest.priceRangePerTwo}
                    </span>
                  </div>

                  <p className="text-xs text-[#4A6652] font-medium">
                    Orari: {rest.hours} ({rest.hoursStatus === 'verified' ? 'verificato' : 'da verificare'})
                  </p>

                  <div className="text-xs text-[#211B19]">
                    <span className="font-semibold text-[#7A1E2E]">Specialità: </span>
                    {rest.specialties.join(', ')}
                  </div>

                  {rest.menuHighlights.length > 0 && (
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] p-2.5 space-y-1 text-xs">
                      <div className="font-semibold text-[#5C524D]">Piatti indicativi</div>
                      {rest.menuHighlights.map((m, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span>
                            <strong>{m.fr}</strong> — {m.it}
                          </span>
                          {m.price && (
                            <span className="font-mono-tabular text-[#7A1E2E] shrink-0">
                              {m.price}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-[#5C524D]">
                    <strong>Opzione analcolica:</strong> {rest.nonAlcoholicNote}
                  </p>
                  <p className="text-xs text-[#5C524D]">
                    <strong>Note prenotazione:</strong> {rest.bookingNote}
                  </p>
                  {rest.alternativesNearby.length > 0 && (
                    <p className="text-xs text-[#5C524D]">
                      <strong>Alternative vicine:</strong> {rest.alternativesNearby.join(' · ')}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <a
                      href={rest.walking}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#7A1E2E] text-white text-xs font-semibold"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Maps
                    </a>
                    <a
                      href={rest.citymapper}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="touch-target inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4A6652] text-white text-xs font-semibold"
                    >
                      <TrainFront className="w-3.5 h-3.5" /> Citymapper
                    </a>
                    {rest.officialUrl && (
                      <a
                        href={rest.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="touch-target inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5DCD0] text-xs font-semibold text-[#211B19]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Sito
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
