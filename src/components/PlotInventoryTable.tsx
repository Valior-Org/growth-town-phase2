import { useMemo, useState } from 'react';
import { ArrowUpDown, Crosshair, X } from 'lucide-react';
import type { PlotEnriched } from '../types';
import { BLOCK_META, STATUS_META, formatINR, formatLakhs } from '../utils/format';
import { trackEvent } from '../utils/analytics';

interface PlotInventoryTableProps {
  plots: PlotEnriched[];
  matchedIds: Set<number>;
  selectedPlotId: number | null;
  onLocatePlot: (id: number) => void;
  onResetFilters?: () => void;
}

type SortKey = 'id' | 'areaSqFt' | 'totalPrice' | 'status';

/**
 * Clean editorial plot ledger & comparison table.
 * Intentionally avoids duplicating filter controls — reflects the single
 * unified filter bar directly above the interactive 3D/2D map.
 */
export function PlotInventoryTable({
  plots,
  matchedIds,
  selectedPlotId,
  onLocatePlot,
  onResetFilters,
}: PlotInventoryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);

  const filtered = useMemo(() => {
    const arr = plots.filter((p) => matchedIds.has(p.id));
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'id') cmp = a.id - b.id;
      else if (sortKey === 'areaSqFt') cmp = a.areaSqFt - b.areaSqFt;
      else if (sortKey === 'totalPrice') cmp = a.totalPrice - b.totalPrice;
      else cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
    return arr;
  }, [plots, matchedIds, sortKey, sortAsc]);

  const visibleRows = showAllRows ? filtered : filtered.slice(0, 24);
  const comparedPlots = useMemo(
    () => plots.filter((p) => compareIds.includes(p.id)),
    [plots, compareIds]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      const next = [...prev, id];
      trackEvent('apply_plot_filter', {
        filter_type: 'compare',
        filter_value: next.length,
        button_location: 'inventory_table',
      });
      return next;
    });
  };

  return (
    <section
      id="inventory"
      className="scroll-mt-24 border-t border-neutral-200/80 py-14 sm:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-[11px] font-medium tracking-[0.16em] text-neutral-400 uppercase">
            Plot Ledger · Phase 2
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#111315] sm:text-4xl">
            Inventory &amp; comparison
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            Showing{' '}
            <span className="font-semibold text-[#111315] tabular-nums">
              {filtered.length}
            </span>{' '}
            plot{filtered.length === 1 ? '' : 's'} matching your active filter above — select up to 3 to compare side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-[#111315] transition hover:bg-neutral-50"
            >
              <X className="h-3.5 w-3.5" />
              Clear compare ({compareIds.length}/3)
            </button>
          )}
          <a
            href="#map-viewport"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f6] px-4 py-2 text-xs font-medium text-[#111315] transition hover:bg-neutral-200"
          >
            Adjust filters on map
          </a>
        </div>
      </div>

      {/* Side-by-Side Comparison Sheet */}
      {comparedPlots.length > 0 && (
        <div className="mb-6 overflow-x-auto rounded-2xl border border-[#111315]/10 bg-[#f6f8fa] p-5">
          <div className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-[#4c779e] uppercase">
            Comparing {comparedPlots.length} selected plot{comparedPlots.length > 1 ? 's' : ''}
          </div>
          <table className="w-full min-w-[480px] text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2 pr-4 font-medium">Plot #</th>
                <th className="py-2 pr-4 font-medium">Block</th>
                <th className="py-2 pr-4 font-medium">Dimensions</th>
                <th className="py-2 pr-4 font-medium">Area</th>
                <th className="py-2 pr-4 font-medium">Facing / Road</th>
                <th className="py-2 pr-4 font-medium">Est. Price</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/70">
              {comparedPlots.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-display font-bold text-[#111315]">#{p.id}</td>
                  <td className="py-2.5 pr-4 text-neutral-700">{BLOCK_META[p.block].shortLabel}</td>
                  <td className="py-2.5 pr-4 text-neutral-700">{p.dimensions}</td>
                  <td className="py-2.5 pr-4 text-neutral-700">
                    {p.areaSqFt.toLocaleString('en-IN')} sq.ft ({p.areaCents.toFixed(2)}¢)
                  </td>
                  <td className="py-2.5 pr-4 text-neutral-700">
                    {p.facing} · {p.roadWidthFt} ft
                  </td>
                  <td className="py-2.5 pr-4 font-semibold text-[#111315]">
                    {formatLakhs(p.totalPrice)}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`text-xs font-medium ${
                        p.status === 'available'
                          ? 'text-emerald-700'
                          : p.status === 'booked'
                          ? 'text-amber-700'
                          : 'text-neutral-400'
                      }`}
                    >
                      {STATUS_META[p.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Clean Minimal Hairline Table */}
      <div className="overflow-x-auto rounded-2xl border border-neutral-200/90 bg-white">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#fafafa] text-[10px] font-semibold tracking-[0.12em] text-neutral-500 uppercase">
            <tr>
              <th className="w-12 px-4 py-3.5">Cmp</th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-[#111315]"
                >
                  Plot <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3.5">Block</th>
              <th className="px-3 py-3.5">Dimensions</th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleSort('areaSqFt')}
                  className="inline-flex items-center gap-1 hover:text-[#111315]"
                >
                  Area <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3.5">Facing / Road</th>
              <th className="px-3 py-3.5">Rate / sq.ft</th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleSort('totalPrice')}
                  className="inline-flex items-center gap-1 hover:text-[#111315]"
                >
                  Est. Price <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-[#111315]"
                >
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3.5 text-right">Locate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-12 text-center text-sm text-neutral-500">
                  No plots match the active filter.
                  {onResetFilters && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
                      >
                        Reset to available plots
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              visibleRows.map((p) => {
                const checked = compareIds.includes(p.id);
                const isSel = p.id === selectedPlotId;
                return (
                  <tr
                    key={p.id}
                    className={`transition hover:bg-neutral-50 ${isSel ? 'bg-[#f0f5fa]' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Compare plot ${p.id}`}
                        checked={checked}
                        disabled={!checked && compareIds.length >= 3}
                        onChange={() => toggleCompare(p.id)}
                        className="h-3.5 w-3.5 accent-[#111315]"
                      />
                    </td>
                    <td className="px-3 py-3 font-display text-sm font-bold text-[#111315]">
                      #{p.id}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700">
                        <span
                          className="h-2.5 w-2.5 rounded-sm border border-black/15"
                          style={{ backgroundColor: BLOCK_META[p.block].swatch }}
                        />
                        {BLOCK_META[p.block].shortLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-neutral-600">{p.dimensions}</td>
                    <td className="px-3 py-3 text-neutral-700">
                      {p.areaSqFt.toLocaleString('en-IN')} sq.ft
                      <span className="ml-1 text-neutral-400">({p.areaCents.toFixed(2)}¢)</span>
                    </td>
                    <td className="px-3 py-3 text-neutral-600">
                      {p.facing} · {p.roadWidthFt} ft
                      {p.isCorner ? ' · Corner' : ''}
                    </td>
                    <td className="px-3 py-3 text-neutral-500">{formatINR(p.ratePerSqFt)}</td>
                    <td className="px-3 py-3 font-semibold text-[#111315]">
                      {formatLakhs(p.totalPrice)}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`text-xs font-medium ${
                          p.status === 'available'
                            ? 'text-emerald-700'
                            : p.status === 'booked'
                            ? 'text-amber-700'
                            : 'text-neutral-400'
                        }`}
                      >
                        {STATUS_META[p.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onLocatePlot(p.id);
                          document
                            .getElementById('map-viewport')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium text-[#111315] transition hover:border-[#111315] hover:bg-neutral-50"
                      >
                        <Crosshair className="h-3 w-3" />
                        Focus
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 24 && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllRows((v) => !v)}
            className="rounded-full border border-neutral-200 bg-white px-6 py-2.5 text-xs font-semibold text-[#111315] transition hover:bg-neutral-50"
          >
            {showAllRows ? 'Show fewer rows' : `Show all ${filtered.length} plots`}
          </button>
        </div>
      )}
    </section>
  );
}
