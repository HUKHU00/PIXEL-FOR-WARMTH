import { useState, type MouseEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  formatCurrency,
  getPixelCoords,
  isSweaterCellCode,
  makePixelKey,
  SANTA_COLS,
  SANTA_GRID_CELLS,
  SWEATER_EDITIONS,
  SWEATER_MASK,
  type PixelSponsorship,
  type SantaGridCode,
  type SweaterEdition,
} from '../utils/sweater';

interface SweaterGridProps {
  activeSweater: SweaterEdition;
  onChangeSweater: (edition: SweaterEdition) => void;
  claimedMap: Record<string, PixelSponsorship>;
  selectedPixelIndex: number | null;
  highlightedPixelIndex: number | null;
  onSelectOpenPixel: (index: number) => void;
  onSelectClaimedPixel: (pixel: PixelSponsorship) => void;
}

interface TooltipState {
  pixel: PixelSponsorship;
  x: number;
  y: number;
}

function getSantaOpenCellStyle(code: SantaGridCode): string {
  switch (code) {
    case 'R':
      return 'bg-[#b91c1c] border border-red-400/35 hover:bg-amber-400';
    case 'G':
      return 'bg-[#15803d] border border-emerald-400/30 hover:bg-amber-400';
    case 'W':
      return 'bg-[#e2e8f0] border border-white/60 hover:bg-amber-300';
    case 'Y':
      return 'bg-[#eab308] border border-yellow-200/60 hover:bg-amber-300';
    case 'F':
      return 'bg-[#fdba74] border border-orange-200/60 hover:bg-amber-300';
    case 'K':
      return 'bg-[#1e293b] border border-slate-500/50 hover:bg-amber-400';
    default:
      return '';
  }
}

function getSkyArtCellClass(code: SantaGridCode): string {
  switch (code) {
    case 's':
      return 'bg-[#dc2626] border border-red-400/40 rounded-[2px]';
    case 'g':
      return 'bg-[#f59e0b] border border-amber-300/50 rounded-[2px]';
    case 'd':
      return 'bg-[#b45309] border border-amber-700/50 rounded-[2px]';
    case 'n':
      return 'bg-[#ef4444] border border-red-300/70 rounded-[2px]';
    case 'h':
      return 'bg-[#f1f5f9] border border-white/60 rounded-[2px]';
    default:
      return 'border border-[#1c2432]/75 bg-[#101620]/65';
  }
}

export function SweaterGrid({
  activeSweater,
  onChangeSweater,
  claimedMap,
  selectedPixelIndex,
  highlightedPixelIndex,
  onSelectOpenPixel,
  onSelectClaimedPixel,
}: SweaterGridProps) {
  const [hoveredTooltip, setHoveredTooltip] = useState<TooltipState | null>(null);
  const [activePreviewPixel, setActivePreviewPixel] = useState<PixelSponsorship | null>(null);

  const edition = SWEATER_EDITIONS[activeSweater];
  const inspectedPixel =
    hoveredTooltip?.pixel ??
    (activePreviewPixel && activePreviewPixel.sweaterId === activeSweater ? activePreviewPixel : null) ??
    (highlightedPixelIndex !== null
      ? claimedMap[makePixelKey(activeSweater, highlightedPixelIndex)] ?? null
      : null);

  const handleMouseMove = (event: MouseEvent<HTMLButtonElement>, claimed: PixelSponsorship) => {
    const padding = 16;
    const tooltipWidth = 260;
    const tooltipHeight = 120;
    const x = Math.min(
      event.clientX + 14,
      (typeof window !== 'undefined' ? window.innerWidth : 1200) - tooltipWidth - padding
    );
    const y = Math.min(
      event.clientY + 14,
      (typeof window !== 'undefined' ? window.innerHeight : 800) - tooltipHeight - padding
    );
    setHoveredTooltip({ pixel: claimed, x, y });
  };

  return (
    <div className="bg-[#141b25] border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2.5">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-white tracking-tight">
            {edition.name}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{edition.subtitle}</p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#0e131b] border border-slate-800 rounded-lg"
          role="group"
          aria-label="Sweater design edition"
        >
          {(['santa', 'classic'] as const).map((edKey) => {
            const active = activeSweater === edKey;
            return (
              <button
                key={edKey}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setHoveredTooltip(null);
                  setActivePreviewPixel(null);
                  onChangeSweater(edKey);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {SWEATER_EDITIONS[edKey].shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fine dark pixel-grid backdrop matching reference design */}
      <div
        className={`w-full mx-auto bg-[#0d131c] rounded-lg p-2 ${
          activeSweater === 'santa' ? 'max-w-[415px]' : 'max-w-[360px]'
        }`}
        data-testid="sweater-grid"
      >
        <div
          className="grid gap-[1.5px] sm:gap-[2px]"
          style={{
            gridTemplateColumns: `repeat(${
              activeSweater === 'santa' ? SANTA_COLS : 20
            }, minmax(0, 1fr))`,
          }}
        >
          {activeSweater === 'santa'
            ? SANTA_GRID_CELLS.map((code, index) => {
                if (!isSweaterCellCode(code)) {
                  return (
                    <div
                      key={index}
                      aria-hidden="true"
                      className={`aspect-square ${getSkyArtCellClass(code)}`}
                    />
                  );
                }

                const claimed = claimedMap[makePixelKey('santa', index)];
                const coords = getPixelCoords(index, 'santa');
                const isSelected =
                  selectedPixelIndex === index || highlightedPixelIndex === index;

                if (claimed) {
                  const isVip = claimed.tier === 'vip';
                  return (
                    <button
                      key={index}
                      type="button"
                      data-testid={`pixel-${index}`}
                      data-pixel-state={isVip ? 'vip' : 'claimed'}
                      aria-label={`Pixel ${coords.label} — Sponsored by ${claimed.sponsorName} (${
                        isVip ? 'VIP Gold' : 'Standard'
                      }): ${claimed.message}`}
                      onClick={() => {
                        setActivePreviewPixel(claimed);
                        onSelectClaimedPixel(claimed);
                      }}
                      onMouseEnter={(e) => {
                        setActivePreviewPixel(claimed);
                        handleMouseMove(e, claimed);
                      }}
                      onMouseMove={(e) => handleMouseMove(e, claimed)}
                      onMouseLeave={() => setHoveredTooltip(null)}
                      onFocus={() => setActivePreviewPixel(claimed)}
                      className={`aspect-square rounded-[2px] relative transition-transform duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        isVip
                          ? 'bg-amber-400 border border-yellow-200 shadow-[0_0_8px_rgba(245,158,11,0.65)] hover:scale-125 hover:z-10'
                          : 'bg-emerald-400 border border-emerald-200 shadow-[0_0_7px_rgba(52,211,153,0.55)] hover:scale-125 hover:z-10'
                      } ${isSelected ? 'ring-2 ring-white scale-120 z-10' : ''}`}
                    />
                  );
                }

                return (
                  <button
                    key={index}
                    type="button"
                    data-testid={`pixel-${index}`}
                    data-pixel-state="open"
                    aria-label={`Pixel ${coords.label} — Open sweater stitch, click to sponsor`}
                    onClick={() => onSelectOpenPixel(index)}
                    className={`aspect-square rounded-[2px] transition-transform duration-150 ease-out cursor-pointer hover:scale-125 hover:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${getSantaOpenCellStyle(
                      code
                    )} ${isSelected ? 'ring-2 ring-amber-300 scale-120 z-10' : ''}`}
                  />
                );
              })
            : SWEATER_MASK.map((isSweater, index) => {
                if (isSweater === 0) {
                  return (
                    <div
                      key={index}
                      aria-hidden="true"
                      className="aspect-square border border-[#1c2432]/75 bg-[#101620]/65"
                    />
                  );
                }

                const claimed = claimedMap[makePixelKey('classic', index)];
                const coords = getPixelCoords(index, 'classic');
                const isSelected =
                  selectedPixelIndex === index || highlightedPixelIndex === index;

                if (claimed) {
                  const isVip = claimed.tier === 'vip';
                  return (
                    <button
                      key={index}
                      type="button"
                      data-testid={`pixel-${index}`}
                      data-pixel-state={isVip ? 'vip' : 'claimed'}
                      aria-label={`Pixel ${coords.label} — Sponsored by ${claimed.sponsorName} (${
                        isVip ? 'VIP Gold' : 'Standard'
                      }): ${claimed.message}`}
                      onClick={() => {
                        setActivePreviewPixel(claimed);
                        onSelectClaimedPixel(claimed);
                      }}
                      onMouseEnter={(e) => {
                        setActivePreviewPixel(claimed);
                        handleMouseMove(e, claimed);
                      }}
                      onMouseMove={(e) => handleMouseMove(e, claimed)}
                      onMouseLeave={() => setHoveredTooltip(null)}
                      onFocus={() => setActivePreviewPixel(claimed)}
                      className={`aspect-square rounded-[2px] sm:rounded-[3px] transition-transform duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        isVip
                          ? 'bg-amber-400 border border-amber-200/80 shadow-[0_0_8px_rgba(245,158,11,0.55)] hover:scale-120 hover:z-10'
                          : 'bg-emerald-500 border border-emerald-300/60 shadow-[0_0_6px_rgba(16,185,129,0.45)] hover:scale-120 hover:z-10'
                      } ${isSelected ? 'ring-2 ring-white scale-115 z-10' : ''}`}
                    />
                  );
                }

                return (
                  <button
                    key={index}
                    type="button"
                    data-testid={`pixel-${index}`}
                    data-pixel-state="open"
                    aria-label={`Pixel ${coords.label} — Open sweater stitch, click to sponsor`}
                    onClick={() => onSelectOpenPixel(index)}
                    className={`aspect-square rounded-[2px] sm:rounded-[3px] bg-[#991b1b] border border-red-400/35 hover:bg-amber-400 hover:border-amber-200 hover:scale-125 hover:z-10 transition-transform duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                      isSelected ? 'ring-2 ring-amber-300 bg-amber-400 scale-120 z-10' : ''
                    }`}
                  />
                );
              })}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          {inspectedPixel ? (
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums text-slate-300">
                  {getPixelCoords(inspectedPixel.pixelIndex, inspectedPixel.sweaterId).label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-white truncate">
                  {inspectedPixel.sponsorName}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    inspectedPixel.tier === 'vip'
                      ? 'text-amber-400 font-medium'
                      : 'text-emerald-400 font-medium'
                  }
                >
                  {inspectedPixel.tier === 'vip' ? 'VIP Gold' : 'Standard'} (
                  {formatCurrency(inspectedPixel.amountCents)})
                </span>
              </div>
              <p className="text-sm text-slate-200 mt-0.5 line-clamp-1">
                {inspectedPixel.message}
              </p>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400">
              Hover or tap any glowing stitch to read its wish, or click any sweater stitch to sponsor it.
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 shrink-0">
          {inspectedPixel?.tier === 'vip' && inspectedPixel.link && (
            <a
              href={inspectedPixel.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 whitespace-nowrap"
            >
              Visit link
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-400 inline-block" aria-hidden="true" />
            Standard ($2)
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-amber-400 inline-block" aria-hidden="true" />
            VIP ($9)
          </span>
        </div>
      </div>

      {hoveredTooltip && (
        <div
          role="tooltip"
          style={{ left: `${hoveredTooltip.x}px`, top: `${hoveredTooltip.y}px` }}
          className="fixed z-50 pointer-events-none max-w-[260px] bg-[#141b25] border border-slate-600 rounded-lg px-3.5 py-2.5 shadow-2xl hidden sm:block"
        >
          <p className="text-xs font-medium text-slate-200">
            Block {getPixelCoords(hoveredTooltip.pixel.pixelIndex, hoveredTooltip.pixel.sweaterId).label}{' '}
            sponsored by <span className="text-white font-semibold">{hoveredTooltip.pixel.sponsorName}</span>
          </p>
          <p className="text-xs text-amber-200/95 mt-1 leading-relaxed">
            “{hoveredTooltip.pixel.message}”
          </p>
        </div>
      )}
    </div>
  );
}
