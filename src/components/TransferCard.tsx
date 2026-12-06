import React from 'react';
import {
  Footprints,
  TrainFront,
  Bus,
  Navigation,
  AlertTriangle,
  ChevronDown,
  Compass,
} from 'lucide-react';
import { TransferSegment } from '../types/travel';

interface TransferCardProps {
  transfer: TransferSegment;
  destinationName: string;
}

export const TransferCard: React.FC<TransferCardProps> = ({
  transfer,
  destinationName,
}) => {
  const isWalk = transfer.mode === 'PIEDI';
  const isShuttle = transfer.mode === 'NAVETTA' || transfer.mode === 'BUS';

  const Icon = isWalk ? Footprints : isShuttle ? Bus : TrainFront;

  return (
    <details className="group ml-3 border-l border-[#E5DCD0] pl-3 sm:ml-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-[#5C524D] [&::-webkit-details-marker]:hidden">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-[#4A6652]" />
        <span className="flex-1">
          <span className="font-semibold">{transfer.routeSummary ?? transfer.modeLabel}</span>
          {!transfer.routeSummary && transfer.direction && ' verso ' + transfer.direction}
          {!transfer.routeSummary && transfer.arrivalStation && ' → ' + transfer.arrivalStation}
          {isWalk && transfer.durationLabel && ' · ' + transfer.durationLabel}
          {transfer.distanceLabel && ' · ' + transfer.distanceLabel}
          {transfer.isUncertain && <span className="text-[#6E4F16]"> · Da verificare</span>}
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>

      <div className="space-y-2 pb-3 text-xs">
        {/* Structured summary pills when available */}
        {!transfer.routeSummary && (transfer.direction || transfer.arrivalStation) && (
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#211B19]">
            {transfer.direction && (
              <span>
                <strong className="text-[#5C524D]">Direzione:</strong> {transfer.direction}
              </span>
            )}
            {transfer.arrivalStation && (
              <span>
                <strong className="text-[#5C524D]">Arrivo:</strong> {transfer.arrivalStation}
              </span>
            )}
          </div>
        )}

        {/* Full original instruction text */}
        <p className="text-[#211B19] leading-relaxed">{transfer.rawDetails}</p>

        {/* Uncertain path notice or direct Maps + Citymapper */}
        {transfer.isUncertain ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5DCD0]">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E4F16]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#9A7432]" />
              Da verificare — sede/percorso esatto da confermare
            </span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destinationName + ' Paris')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#DFC99B] text-[#6E4F16] font-semibold hover:bg-[#F6EEDB]"
            >
              <Compass className="w-3.5 h-3.5" /> Apri pianificatore Maps
            </a>
          </div>
        ) : (
          (transfer.mapsUrl || transfer.citymapperUrl) && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#E5DCD0]/70">
              {transfer.mapsUrl && (
                <a
                  href={transfer.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#7A1E2E] text-white font-semibold hover:bg-[#5E1522]"
                >
                  <Navigation className="w-3 h-3" /> Google Maps
                </a>
              )}
              {transfer.citymapperUrl && (
                <a
                  href={transfer.citymapperUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4A6652] text-white font-semibold hover:opacity-90"
                >
                  <TrainFront className="w-3 h-3" /> Citymapper
                </a>
              )}
            </div>
          )
        )}
      </div>
    </details>
  );
};
