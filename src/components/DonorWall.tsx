import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import {
  filterAndSortWishes,
  formatCurrency,
  getPixelCoords,
  SWEATER_EDITIONS,
  type PixelSponsorship,
  type SponsorshipTier,
  type SweaterEdition,
} from '../utils/sweater';

interface DonorWallProps {
  claimedMap: Record<string, PixelSponsorship>;
  onFocusPixel: (sweaterId: SweaterEdition, pixelIndex: number) => void;
}

export function DonorWall({ claimedMap, onFocusPixel }: DonorWallProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | SponsorshipTier>('all');

  const wishes = useMemo(
    () => filterAndSortWishes(claimedMap, searchQuery, tierFilter, 'all'),
    [claimedMap, searchQuery, tierFilter]
  );

  return (
    <section id="donor-wall" className="pt-14 border-t border-slate-800/80">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Donor Wishes
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Every stitch carries a note from someone helping fund winter blankets.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="wish-search" className="sr-only">
              Search donor wishes
            </label>
            <input
              id="wish-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, wish, or R7·C8"
              className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg bg-[#141b25] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#141b25] border border-slate-800 rounded-lg"
            role="group"
            aria-label="Filter donor wishes by tier"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'vip', label: 'VIP Gold' },
                { id: 'standard', label: 'Standard' },
              ] as const
            ).map((tab) => {
              const active = tierFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTierFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {wishes.length === 0 ? (
        <div className="bg-[#141b25] border border-slate-800 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-300">No wishes match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setTierFilter('all');
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {wishes.map((wish) => {
            const coords = getPixelCoords(wish.pixelIndex, wish.sweaterId);
            const isVip = wish.tier === 'vip';
            return (
              <article
                key={`${wish.sweaterId}:${wish.pixelIndex}`}
                className="bg-[#141b25] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
                    <span className="font-mono tabular-nums text-slate-300">
                      {coords.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300">
                      {SWEATER_EDITIONS[wish.sweaterId].shortName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isVip ? 'text-amber-400 font-medium' : 'text-emerald-400 font-medium'}>
                      {isVip ? 'VIP Gold' : 'Standard'} ({formatCurrency(wish.amountCents)})
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white">
                    {wish.sponsorName}
                  </h3>
                  <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {wish.message}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={() => onFocusPixel(wish.sweaterId, wish.pixelIndex)}
                    className="text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Highlight on sweater
                  </button>

                  {isVip && wish.link && (
                    <a
                      href={wish.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 truncate"
                    >
                      Visit site
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
