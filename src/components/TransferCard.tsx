import React from 'react';
import {
  Footprints,
  TrainFront,
  Bus,
  Navigation,
  AlertTriangle,
  ArrowDown,
  Clock,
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
    <div className="relative pl-5 py-1.5">
      {/* Vertical connector line */}
      <div
        aria-hidden="true"
        className="absolute left-2.5 top-0 bottom-0 w-0.5 bg-[#DFC99B]/80"
      />

      <div className="rounded-xl bg-[#F3ECE1]/85 border border-[#E5DCD0] px-3.5 py-2.5 text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-[#4A6652] bg-[#EBF1EC] px-2 py-0.5 rounded-md border border-[#BBD0C0]">
              <Icon className="w-3.5 h-3.5" />
              {transfer.modeLabel}
            </span>

            {transfer.lines?.map((line, i) => (
              <span
                key={`${line.label}-${i}`}
                style={{ backgroundColor: line.bgColor, color: line.textColor }}
                className="font-mono-tabular font-bold px-2 py-0.5 rounded-md text-[11px] shadow-xs"
              >
                {line.label}
              </span>
            ))}

            {transfer.durationLabel && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[#5C524D] bg-[#FFFDF9] px-2 py-0.5 rounded-md border border-[#E5DCD0]">
                <Clock className="w-3 h-3 text-[#7A1E2E]" />
                {transfer.durationLabel}
              </span>
            )}

            {transfer.distanceLabel && (
              <span className="font-mono-tabular text-[#5C524D] bg-[#FFFDF9] px-2 py-0.5 rounded-md border border-[#E5DCD0]">
                {transfer.distanceLabel}
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-[#5C524D] font-medium">
            <ArrowDown className="w-3 h-3 text-[#7A1E2E]" />
            Verso {destinationName}
          </span>
        </div>

        {/* Structured summary pills when available */}
        {(transfer.direction || transfer.arrivalStation) && (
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
    </div>
  );
};
