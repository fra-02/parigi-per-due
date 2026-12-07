import React, { useState } from 'react';
import {
  X,
  FileDown,
  ExternalLink,
  CheckSquare,
  Square,
  AlertTriangle,
  ArrowRight,
  Landmark,
  Info,
} from 'lucide-react';
import { MUSEUM_GUIDES, MONUMENT_MINI_GUIDES } from '../data/museumGuides';
import { MuseumArtwork } from '../types/travel';

interface MuseumsGuideModalProps {
  initialMuseum?: 'orangerie' | 'orsay' | 'louvre' | 'monuments';
  museumChecks: Record<string, boolean>;
  onToggleArtwork: (artworkId: string) => void;
  onClose: () => void;
}

const AVAILABILITY_BADGE: Record<
  MuseumArtwork['availability'],
  { label: string; cls: string }
> = {
  esposta: {
    label: 'In percorso',
    cls: 'bg-sage-soft text-sage border-[#BBD0C0]',
  },
  da_verificare: {
    label: 'Da verificare (*)',
    cls: 'bg-gold-soft text-gold border-[#DFC99B]',
  },
  chiusa_o_prestito: {
    label: 'Sala chiusa / Non accessibile',
    cls: 'bg-[#FBEAE8] text-bordeaux border-[#E7B7B2]',
  },
  facoltativa: {
    label: 'Facoltativa / Extra',
    cls: 'bg-bg-muted text-ink-muted border-[#DDD1C2]',
  },
};

export const MuseumsGuideModal: React.FC<MuseumsGuideModalProps> = ({
  initialMuseum = 'orangerie',
  museumChecks,
  onToggleArtwork,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'orangerie' | 'orsay' | 'louvre' | 'monuments'>(
    initialMuseum
  );

  const currentMuseum = MUSEUM_GUIDES.find((m) => m.id === activeTab);

  const allArtworksInCurrent =
    currentMuseum?.blocks.flatMap((b) => b.artworks) ?? [];
  const checkedCount = allArtworksInCurrent.filter((a) => museumChecks[a.id]).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guide Musei e Monumenti"
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-bg-cream w-full max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl border border-border-warm shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-bordeaux bg-gradient-to-r from-bordeaux to-bordeaux-dark text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Landmark className="w-5 h-5 shrink-0 text-gold-soft" />
            <div className="min-w-0">
              <h2 className="font-serif-editorial text-lg font-semibold truncate">
                Guide Musei & Percorsi
              </h2>
              <p className="text-xs text-white">
                Consultabili offline · PDF inclusi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi guida musei"
            className="touch-target flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white p-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-3 pb-2 bg-bg-card border-b border-border-warm flex gap-1.5 overflow-x-auto shrink-0">
          {[
            { id: 'orangerie', label: 'Orangerie (10/12)' },
            { id: 'orsay', label: 'Orsay (10/12)' },
            { id: 'louvre', label: 'Louvre (11/12)' },
            { id: 'monuments', label: 'Opéra & Chiese' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(tab.id as 'orangerie' | 'orsay' | 'louvre' | 'monuments')
              }
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 border transition-colors ${
                activeTab === tab.id
                  ? 'bg-bordeaux text-white border-bordeaux'
                  : 'bg-bg-cream text-ink border-border-warm'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {currentMuseum ? (
            <>
              {/* Museum Overview & PDF */}
              <section className="rounded-2xl bg-bg-card border border-border-warm p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-wider text-bordeaux font-bold">
                      {currentMuseum.dayDate.slice(8)}/12 · {currentMuseum.timeWindow}
                    </p>
                    <h3 className="font-serif-editorial text-xl font-semibold text-ink">
                      {currentMuseum.name}
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-sage-soft text-sage">
                    {checkedCount}/{allArtworksInCurrent.length} spuntate
                  </span>
                </div>

                <p className="text-xs text-ink bg-gold-soft/70 border border-[#DFC99B] rounded-xl p-3 leading-relaxed">
                  <strong>Priorità:</strong> {currentMuseum.priorityNote}
                </p>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={currentMuseum.pdfPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-bordeaux text-white text-xs font-semibold hover:bg-bordeaux-dark"
                  >
                    <FileDown className="w-4 h-4" />
                    Apri PDF percorso (offline)
                  </a>
                  <a
                    href={currentMuseum.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-bg-cream border border-border-warm text-ink text-xs font-semibold hover:bg-bg-muted"
                  >
                    <ExternalLink className="w-4 h-4 text-sage" />
                    Sito ufficiale
                  </a>
                </div>
              </section>

              {/* Schematic Route */}
              <section className="rounded-2xl bg-bg-card border border-border-warm p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sage">
                  Percorso schematico (orientativo)
                </h4>
                <div className="space-y-2">
                  {currentMuseum.routeSummary.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-xs bg-bg-cream border border-border-warm rounded-xl p-2.5"
                    >
                      <span className="font-mono-tabular font-bold px-2 py-0.5 rounded-md bg-bordeaux text-white shrink-0">
                        Liv. {step.level}
                      </span>
                      <div>
                        <div className="font-semibold text-ink">{step.label}</div>
                        <div className="text-ink-muted">{step.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Official Note */}
              <div className="rounded-xl bg-bg-muted border border-border-warm p-3 text-xs text-ink-muted flex items-start gap-2">
                <Info className="w-4 h-4 text-bordeaux shrink-0 mt-0.5" />
                <span>{currentMuseum.officialNote}</span>
              </div>

              {/* Blocks & Artworks */}
              <div className="space-y-3">
                {currentMuseum.blocks.map((block) => {
                  const isClosed = block.status === 'chiusa';
                  const isOptional = block.status === 'facoltativa';
                  return (
                    <section
                      key={block.id}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        isClosed
                          ? 'bg-[#FBEAE8]/70 border-[#E7B7B2]'
                          : isOptional
                          ? 'bg-bg-cream border-border-warm'
                          : 'bg-bg-card border-border-warm shadow-xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-tabular font-bold">
                            <span className="px-2 py-0.5 rounded-md bg-ink text-white">
                              {block.level}
                            </span>
                            {block.wing && (
                              <span className="px-2 py-0.5 rounded-md bg-bg-muted text-ink border border-border-warm">
                                Ala {block.wing}
                              </span>
                            )}
                            {block.roomNumber && (
                              <span className="px-2 py-0.5 rounded-md bg-gold-soft text-gold border border-[#DFC99B]">
                                {block.roomNumber}
                              </span>
                            )}
                          </div>
                          <h4 className="font-serif-editorial text-base font-semibold text-ink mt-1.5">
                            {block.title}
                          </h4>
                        </div>

                        {isClosed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-bordeaux text-white">
                            <AlertTriangle className="w-3 h-3" /> CHIUSA
                          </span>
                        )}
                      </div>

                      {block.description && (
                        <p className="text-xs text-ink-muted">{block.description}</p>
                      )}

                      {block.artworks.length > 0 && (
                        <div className="space-y-1.5">
                          {block.artworks.map((art) => {
                            const checked = Boolean(museumChecks[art.id]);
                            const avail = AVAILABILITY_BADGE[art.availability];
                            return (
                              <button
                                key={art.id}
                                type="button"
                                onClick={() => onToggleArtwork(art.id)}
                                className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                                  checked
                                    ? 'bg-sage-soft/70 border-[#BBD0C0]'
                                    : 'bg-white border-border-warm hover:bg-bg-cream'
                                }`}
                              >
                                <span className="mt-0.5 text-bordeaux shrink-0">
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-sage" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div
                                    className={`text-xs font-semibold ${
                                      checked
                                        ? 'line-through text-ink-muted'
                                        : 'text-ink'
                                    }`}
                                  >
                                    {art.originalTitle}
                                  </div>
                                  {art.italianTitle &&
                                    art.italianTitle !== art.originalTitle && (
                                      <div className="text-xs text-ink-muted italic">
                                        {art.italianTitle}
                                      </div>
                                    )}
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    {art.artist && (
                                      <span className="text-xs font-medium text-bordeaux">
                                        {art.artist}
                                      </span>
                                    )}
                                    {art.roomOrGroup && (
                                      <span className="text-xs font-mono-tabular px-1.5 py-0.5 rounded bg-bg-muted text-ink-muted">
                                        {art.roomOrGroup}
                                      </span>
                                    )}
                                    <span
                                      className={`text-xs font-semibold px-1.5 py-0.5 rounded border ${avail.cls}`}
                                    >
                                      {avail.label}
                                    </span>
                                  </div>
                                  {art.note && (
                                    <p className="text-xs text-gold mt-0.5">
                                      {art.note}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {block.nextEnvironment && (
                        <div className="pt-2 border-t border-border-warm/70 flex items-center gap-1.5 text-xs font-semibold text-sage">
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          <span>Ambiente successivo: {block.nextEnvironment}</span>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* Do not search (Orsay) */}
              {currentMuseum.doNotSearch && currentMuseum.doNotSearch.length > 0 && (
                <section className="rounded-2xl bg-[#FBEAE8]/70 border border-[#E7B7B2] p-4 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-bordeaux flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Opere da non cercare (non esposte / in prestito)
                  </h4>
                  <ul className="space-y-1 text-xs text-ink">
                    {currentMuseum.doNotSearch.map((item, idx) => (
                      <li key={idx}>
                        <strong>{item.title}:</strong> {item.reason}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            /* Monuments mini guides: Opéra, Notre-Dame, Sainte-Chapelle */
            <div className="space-y-3">
              {MONUMENT_MINI_GUIDES.map((m) => (
                <section
                  key={m.id}
                  className="rounded-2xl bg-bg-card border border-border-warm p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono-tabular text-bordeaux font-bold">
                        {m.dayDate}
                      </p>
                      <h3 className="font-serif-editorial text-lg font-semibold text-ink">
                        {m.name}
                      </h3>
                      <p className="text-xs text-ink-muted">{m.address}</p>
                    </div>
                    <a
                      href={m.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-bordeaux inline-flex items-center gap-1 underline shrink-0"
                    >
                      Sito <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-ink">
                    {m.points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
