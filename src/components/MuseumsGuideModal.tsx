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
    cls: 'bg-[#EBF1EC] text-[#2F5239] border-[#BBD0C0]',
  },
  da_verificare: {
    label: 'Da verificare (*)',
    cls: 'bg-[#F6EEDB] text-[#6E4F16] border-[#DFC99B]',
  },
  chiusa_o_prestito: {
    label: 'Sala chiusa / Non accessibile',
    cls: 'bg-[#FBEAE8] text-[#7A1E2E] border-[#E7B7B2]',
  },
  facoltativa: {
    label: 'Facoltativa / Extra',
    cls: 'bg-[#F3ECE1] text-[#5C524D] border-[#DDD1C2]',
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
      className="fixed inset-0 z-50 bg-[#211B19]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-[#FAF7F2] w-full max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl border border-[#E5DCD0] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#7A1E2E] to-[#5E1522] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Landmark className="w-5 h-5 shrink-0 text-[#F6EEDB]" />
            <div className="min-w-0">
              <h2 className="font-serif-editorial text-lg font-semibold truncate">
                Guide Musei & Percorsi
              </h2>
              <p className="text-[11px] text-[#F6EEDB]/90">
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
        <div className="px-4 pt-3 pb-2 bg-[#FFFDF9] border-b border-[#E5DCD0] flex gap-1.5 overflow-x-auto shrink-0">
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
                  ? 'bg-[#7A1E2E] text-white border-[#7A1E2E]'
                  : 'bg-[#FAF7F2] text-[#211B19] border-[#E5DCD0]'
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
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#7A1E2E] font-bold">
                      {currentMuseum.dayDate.slice(8)}/12 · {currentMuseum.timeWindow}
                    </p>
                    <h3 className="font-serif-editorial text-xl font-semibold text-[#211B19]">
                      {currentMuseum.name}
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold px-2.5 py-1 rounded-full bg-[#EBF1EC] text-[#2F5239]">
                    {checkedCount}/{allArtworksInCurrent.length} spuntate
                  </span>
                </div>

                <p className="text-xs text-[#211B19] bg-[#F6EEDB]/70 border border-[#DFC99B] rounded-xl p-3 leading-relaxed">
                  <strong>Priorità:</strong> {currentMuseum.priorityNote}
                </p>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={currentMuseum.pdfPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#7A1E2E] text-white text-xs font-semibold hover:bg-[#5E1522]"
                  >
                    <FileDown className="w-4 h-4" />
                    Apri PDF percorso (offline)
                  </a>
                  <a
                    href={currentMuseum.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E5DCD0] text-[#211B19] text-xs font-semibold hover:bg-[#F3ECE1]"
                  >
                    <ExternalLink className="w-4 h-4 text-[#4A6652]" />
                    Sito ufficiale
                  </a>
                </div>
              </section>

              {/* Schematic Route */}
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A6652]">
                  Percorso schematico (orientativo)
                </h4>
                <div className="space-y-2">
                  {currentMuseum.routeSummary.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-xs bg-[#FAF7F2] border border-[#E5DCD0] rounded-xl p-2.5"
                    >
                      <span className="font-mono-tabular font-bold px-2 py-0.5 rounded-md bg-[#7A1E2E] text-white shrink-0">
                        Liv. {step.level}
                      </span>
                      <div>
                        <div className="font-semibold text-[#211B19]">{step.label}</div>
                        <div className="text-[#5C524D]">{step.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Official Note */}
              <div className="rounded-xl bg-[#F3ECE1] border border-[#E5DCD0] p-3 text-xs text-[#5C524D] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#7A1E2E] shrink-0 mt-0.5" />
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
                          ? 'bg-[#FAF7F2] border-[#E5DCD0]'
                          : 'bg-[#FFFDF9] border-[#E5DCD0] shadow-xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-tabular font-bold">
                            <span className="px-2 py-0.5 rounded-md bg-[#211B19] text-white">
                              {block.level}
                            </span>
                            {block.wing && (
                              <span className="px-2 py-0.5 rounded-md bg-[#F3ECE1] text-[#211B19] border border-[#E5DCD0]">
                                Ala {block.wing}
                              </span>
                            )}
                            {block.roomNumber && (
                              <span className="px-2 py-0.5 rounded-md bg-[#F6EEDB] text-[#6E4F16] border border-[#DFC99B]">
                                {block.roomNumber}
                              </span>
                            )}
                          </div>
                          <h4 className="font-serif-editorial text-base font-semibold text-[#211B19] mt-1.5">
                            {block.title}
                          </h4>
                        </div>

                        {isClosed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#7A1E2E] text-white">
                            <AlertTriangle className="w-3 h-3" /> CHIUSA
                          </span>
                        )}
                      </div>

                      {block.description && (
                        <p className="text-xs text-[#5C524D]">{block.description}</p>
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
                                    ? 'bg-[#EBF1EC]/70 border-[#BBD0C0]'
                                    : 'bg-white border-[#E5DCD0] hover:bg-[#FAF7F2]'
                                }`}
                              >
                                <span className="mt-0.5 text-[#7A1E2E] shrink-0">
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-[#4A6652]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div
                                    className={`text-xs font-semibold ${
                                      checked
                                        ? 'line-through text-[#5C524D]'
                                        : 'text-[#211B19]'
                                    }`}
                                  >
                                    {art.originalTitle}
                                  </div>
                                  {art.italianTitle &&
                                    art.italianTitle !== art.originalTitle && (
                                      <div className="text-[11px] text-[#5C524D] italic">
                                        {art.italianTitle}
                                      </div>
                                    )}
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    {art.artist && (
                                      <span className="text-[11px] font-medium text-[#7A1E2E]">
                                        {art.artist}
                                      </span>
                                    )}
                                    {art.roomOrGroup && (
                                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#F3ECE1] text-[#5C524D]">
                                        {art.roomOrGroup}
                                      </span>
                                    )}
                                    <span
                                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${avail.cls}`}
                                    >
                                      {avail.label}
                                    </span>
                                  </div>
                                  {art.note && (
                                    <p className="text-[11px] text-[#6E4F16] mt-0.5">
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
                        <div className="pt-2 border-t border-[#E5DCD0]/70 flex items-center gap-1.5 text-[11px] font-semibold text-[#4A6652]">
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
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1E2E] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Opere da non cercare (non esposte / in prestito)
                  </h4>
                  <ul className="space-y-1 text-xs text-[#211B19]">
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
                  className="rounded-2xl bg-[#FFFDF9] border border-[#E5DCD0] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-mono-tabular text-[#7A1E2E] font-bold">
                        {m.dayDate}
                      </p>
                      <h3 className="font-serif-editorial text-lg font-semibold text-[#211B19]">
                        {m.name}
                      </h3>
                      <p className="text-xs text-[#5C524D]">{m.address}</p>
                    </div>
                    <a
                      href={m.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#7A1E2E] inline-flex items-center gap-1 underline shrink-0"
                    >
                      Sito <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[#211B19]">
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
