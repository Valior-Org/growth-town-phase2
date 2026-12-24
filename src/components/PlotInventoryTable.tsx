import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Crosshair, RotateCcw, Search, X } from 'lucide-react';
import type { PlotBlock, PlotEnriched, PlotFacing, PlotStatus } from '../types';
import { BLOCK_META, STATUS_META, formatINR, formatLakhs } from '../utils/format';
import { trackEvent } from '../utils/analytics';

interface PlotInventoryTableProps {
  plots: PlotEnriched[];
  matchedIds: Set<number>;
  selectedPlotId: number | null;
  onLocatePlot: (id: number) => void;
}

type SortKey = 'id' | 'areaSqFt' | 'totalPrice' | 'status';
type StatusFilter = PlotStatus | 'all';

export function PlotInventoryTable({
  plots,
  matchedIds,
  selectedPlotId,
  onLocatePlot,
}: PlotInventoryTableProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('available');
  const [blockFilter, setBlockFilter] = useState<PlotBlock | 'ALL'>('ALL');
  const [facingFilter, setFacingFilter] = useState<PlotFacing | 'ALL'>('ALL');
  const [cornerOnly, setCornerOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;
    const timer = window.setTimeout(() => {
      trackEvent('search_plot', { button_location: 'inventory_table', query_length: q.length });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const basePlots = useMemo(
    () => plots.filter((p) => matchedIds.has(p.id)),
    [plots, matchedIds]
  );

  const statusCounts = useMemo(() => {
    let available = 0;
    let booked = 0;
    let sold = 0;
    for (const p of basePlots) {
      if (p.status === 'available') available += 1;
      else if (p.status === 'booked') booked += 1;
      else sold += 1;
    }
    return { all: basePlots.length, available, booked, sold };
  }, [basePlots]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
    const arr = basePlots.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (blockFilter !== 'ALL' && p.block !== blockFilter) return false;
      if (facingFilter !== 'ALL' && p.facing !== facingFilter) return false;
      if (cornerOnly && !p.isCorner) return false;
      if (q) {
        const hit =
          String(p.id).includes(q) ||
          BLOCK_META[p.block].label.toLowerCase().includes(q) ||
          p.facing.toLowerCase().includes(q) ||
          p.dimensions.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'id') cmp = a.id - b.id;
      else if (sortKey === 'areaSqFt') cmp = a.areaSqFt - b.areaSqFt;
      else if (sortKey === 'totalPrice') cmp = a.totalPrice - b.totalPrice;
      else cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
    return arr;
  }, [basePlots, statusFilter, blockFilter, facingFilter, cornerOnly, searchQuery, sortKey, sortAsc]);

  const isNonDefaultFilter =
    statusFilter !== 'available' ||
    blockFilter !== 'ALL' ||
    facingFilter !== 'ALL' ||
    cornerOnly ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setStatusFilter('available');
    setBlockFilter('ALL');
    setFacingFilter('ALL');
    setCornerOnly(false);
    setSearchQuery('');
  };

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
      trackEvent('apply_plot_filter', { filter_type: 'compare', filter_value: next.length, button_location: 'inventory_table' });
      return next;
    });
  };

  return (
    <section id="inventory" className="scroll-mt-20 border-t border-stone-200/80 py-10">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
            Full Accessible Ledger · Phase 2
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl">
            Plot inventory & comparison
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Showing <span className="font-semibold text-[#131e19] tabular-nums">{filtered.length}</span>{' '}
            {statusFilter === 'all' ? 'matching' : statusFilter} plot{filtered.length === 1 ? '' : 's'} — select up to 3 to compare side by side.
          </p>
        </div>
        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="inline-flex items-center gap-1 self-start rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <X className="h-3.5 w-3.5" />
            Clear comparison ({compareIds.length}/3)
          </button>
        )}
      </div>

      {/* Table Filter Bar (defaults to Available plots) */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(20,33,28,0.03)] lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter plots by status"
        >
          {(
            [
              { key: 'available', label: 'Available', count: statusCounts.available, dot: 'bg-emerald-500' },
              { key: 'all', label: 'All', count: statusCounts.all, dot: 'bg-stone-400' },
              { key: 'booked', label: 'Booked', count: statusCounts.booked, dot: 'bg-amber-400' },
              { key: 'sold', label: 'Sold', count: statusCounts.sold, dot: 'bg-slate-400' },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatusFilter(item.key);
                  trackEvent('apply_plot_filter', {
                    filter_type: 'inventory_status',
                    filter_value: item.key,
                    button_location: 'inventory_table',
                  });
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                  active
                    ? 'border-[#145a3e] bg-[#145a3e] text-white shadow-sm'
                    : 'border-stone-200 bg-[#faf9f6] text-stone-700 hover:border-stone-300 hover:bg-stone-100'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-white/90' : item.dot}`}
                />
                <span>{item.label}</span>
                <span className={active ? 'text-white/80' : 'text-stone-400'}>
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[145px] flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Plot # (e.g. 62)"
              aria-label="Search plots in inventory table"
              className="w-full rounded-lg border border-stone-200 bg-[#faf9f6] py-1.5 pr-2.5 pl-8 text-xs text-[#131e19] outline-none placeholder:text-stone-400 focus:border-[#145a3e] focus:bg-white focus:ring-2 focus:ring-[#145a3e]/15 sm:w-36"
            />
          </div>

          <select
            value={blockFilter}
            onChange={(e) => {
              const val = e.target.value as PlotBlock | 'ALL';
              setBlockFilter(val);
              trackEvent('apply_plot_filter', {
                filter_type: 'block',
                filter_value: val,
                button_location: 'inventory_table',
              });
            }}
            aria-label="Filter by block"
            className="rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1.5 text-xs font-medium text-stone-700 outline-none focus:border-[#145a3e] focus:bg-white focus:ring-2 focus:ring-[#145a3e]/15"
          >
            <option value="ALL">All blocks</option>
            <option value="PREMIUM">Premium</option>
            <option value="A-BLOCK">A-Block</option>
            <option value="B-BLOCK">B-Block</option>
            <option value="C-BLOCK">C-Block</option>
          </select>

          <select
            value={facingFilter}
            onChange={(e) => setFacingFilter(e.target.value as PlotFacing | 'ALL')}
            aria-label="Filter by facing"
            className="rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1.5 text-xs font-medium text-stone-700 outline-none focus:border-[#145a3e] focus:bg-white focus:ring-2 focus:ring-[#145a3e]/15"
          >
            <option value="ALL">All facings</option>
            <option value="North">North</option>
            <option value="South">South</option>
            <option value="East">East</option>
            <option value="West">West</option>
          </select>

          <button
            type="button"
            aria-pressed={cornerOnly}
            onClick={() => setCornerOnly((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              cornerOnly
                ? 'border-[#145a3e] bg-[#f0f6f3] text-[#145a3e]'
                : 'border-stone-200 bg-[#faf9f6] text-stone-600 hover:bg-stone-100'
            }`}
          >
            Corner
          </button>

          {isNonDefaultFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-50 hover:text-[#131e19]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Comparison Card (when 1–3 plots checked) */}
      {comparedPlots.length > 0 && (
        <div className="mb-5 overflow-x-auto rounded-2xl border border-[#145a3e]/30 bg-[#f0f6f3] p-4">
          <div className="mb-2.5 text-[11px] font-bold tracking-wider text-[#145a3e] uppercase">
            Comparing {comparedPlots.length} selected plot{comparedPlots.length > 1 ? 's' : ''}
          </div>
          <table className="w-full min-w-[480px] text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#145a3e]/20 text-stone-600">
                <th className="py-1.5 pr-3 font-semibold">Plot #</th>
                <th className="py-1.5 pr-3 font-semibold">Block</th>
                <th className="py-1.5 pr-3 font-semibold">Dimensions</th>
                <th className="py-1.5 pr-3 font-semibold">Area</th>
                <th className="py-1.5 pr-3 font-semibold">Facing / Road</th>
                <th className="py-1.5 pr-3 font-semibold">Est. Price</th>
                <th className="py-1.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#145a3e]/10">
              {comparedPlots.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-3 font-display font-bold text-[#131e19]">#{p.id}</td>
                  <td className="py-2 pr-3">{BLOCK_META[p.block].shortLabel}</td>
                  <td className="py-2 pr-3">{p.dimensions}</td>
                  <td className="py-2 pr-3">
                    {p.areaSqFt.toLocaleString('en-IN')} sq.ft ({p.areaCents.toFixed(2)}¢)
                  </td>
                  <td className="py-2 pr-3">
                    {p.facing} · {p.roadWidthFt} ft
                  </td>
                  <td className="py-2 pr-3 font-bold text-[#145a3e]">
                    {formatLakhs(p.totalPrice)}
                  </td>
                  <td className="py-2">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_META[p.status].pillClass}`}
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

      {/* Main Accessible Inventory Table */}
      <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_3px_rgba(20,33,28,0.04)]">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-stone-200 bg-[#faf9f6] text-[11px] font-bold tracking-wider text-stone-500 uppercase">
            <tr>
              <th className="w-12 px-4 py-3">Cmp</th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-[#131e19]"
                >
                  Plot <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3">Block</th>
              <th className="px-3 py-3">Dimensions</th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('areaSqFt')}
                  className="inline-flex items-center gap-1 hover:text-[#131e19]"
                >
                  Area <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3">Facing / Road</th>
              <th className="px-3 py-3">Rate / sq.ft</th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('totalPrice')}
                  className="inline-flex items-center gap-1 hover:text-[#131e19]"
                >
                  Est. Price <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-[#131e19]"
                >
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 text-right">Locate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 tabular-nums">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-sm text-stone-500">
                  No plots match the selected filters.
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#131e19] hover:bg-stone-50"
                    >
                      Show available plots
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              visibleRows.map((p) => {
                const checked = compareIds.includes(p.id);
                const isSel = p.id === selectedPlotId;
                return (
                  <tr
                    key={p.id}
                    className={`transition hover:bg-[#faf9f6] ${isSel ? 'bg-amber-50/60' : ''}`}
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Compare plot ${p.id}`}
                        checked={checked}
                        disabled={!checked && compareIds.length >= 3}
                        onChange={() => toggleCompare(p.id)}
                        className="h-3.5 w-3.5 accent-[#145a3e]"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-display text-sm font-bold text-[#131e19]">
                      #{p.id}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
                        <span
                          className="h-2.5 w-2.5 rounded-sm border border-black/15"
                          style={{ backgroundColor: BLOCK_META[p.block].swatch }}
                        />
                        {BLOCK_META[p.block].shortLabel}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-stone-700">{p.dimensions}</td>
                    <td className="px-3 py-2.5 text-stone-700">
                      {p.areaSqFt.toLocaleString('en-IN')} sq.ft
                      <span className="ml-1 text-stone-400">({p.areaCents.toFixed(2)}¢)</span>
                    </td>
                    <td className="px-3 py-2.5 text-stone-700">
                      {p.facing} · {p.roadWidthFt} ft
                      {p.isCorner ? ' · Corner' : ''}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">{formatINR(p.ratePerSqFt)}</td>
                    <td className="px-3 py-2.5 font-bold text-[#131e19]">
                      {formatLakhs(p.totalPrice)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_META[p.status].pillClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[p.status].dotClass}`} />
                        {STATUS_META[p.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onLocatePlot(p.id);
                          document.getElementById('map-viewport')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#145a3e] transition hover:border-[#145a3e]/40 hover:bg-[#f0f6f3]"
                      >
                        <Crosshair className="h-3 w-3" />
                        View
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
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllRows((v) => !v)}
            className="rounded-xl border border-stone-300 bg-white px-5 py-2 text-xs font-semibold text-[#131e19] transition hover:bg-stone-50"
          >
            {showAllRows
              ? 'Show fewer rows'
              : `Show all ${filtered.length} plots`}
          </button>
        </div>
      )}
    </section>
  );
}
