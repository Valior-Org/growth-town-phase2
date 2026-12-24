import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronDown,
  Compass,
  Home,
  MapPin,
  PhoneCall,
  Share2,
  X,
} from 'lucide-react';
import type { LeadRecord, PlotEnriched, PlotStatus } from '../types';
import { PROJECT_INFO } from '../data/locationData';
import {
  BLOCK_META,
  STATUS_META,
  buildWhatsAppUrl,
  computeEMI,
  formatINR,
  formatLakhs,
} from '../utils/format';
import { trackEvent } from '../utils/analytics';
import { WhatsAppIcon } from './WhatsAppIcon';

interface PlotDetailPanelProps {
  selectedPlot: PlotEnriched | null;
  availablePlots: PlotEnriched[];
  onSelectPlot: (id: number | null) => void;
  showDreamHome: boolean;
  onToggleDreamHome: () => void;
  onChangeStatus: (id: number, status: PlotStatus) => void;
  onAddLead: (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => void;
  onSharePlot: (id: number) => void;
}

export function PlotDetailPanel({
  selectedPlot,
  availablePlots,
  onSelectPlot,
  showDreamHome,
  onToggleDreamHome,
  onChangeStatus,
  onAddLead,
  onSharePlot,
}: PlotDetailPanelProps) {
  const [showEmi, setShowEmi] = useState(false);
  const [downPct, setDownPct] = useState(20);
  const [ratePct, setRatePct] = useState(9.0);
  const [tenureYrs, setTenureYrs] = useState(10);

  const [showCallback, setShowCallback] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadNote, setLeadNote] = useState('');
  const [leadSaved, setLeadSaved] = useState(false);

  const emiValue = useMemo(() => {
    if (!selectedPlot) return 0;
    const loan = selectedPlot.totalPrice * (1 - downPct / 100);
    return computeEMI(loan, ratePct, tenureYrs);
  }, [selectedPlot, downPct, ratePct, tenureYrs]);

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || leadPhone.trim().length < 8) return;
    onAddLead({
      plotId: selectedPlot?.id ?? null,
      name: leadName.trim(),
      phone: leadPhone.trim(),
      note: leadNote.trim(),
    });
    setLeadSaved(true);
    setLeadName('');
    setLeadPhone('');
    setLeadNote('');
    setTimeout(() => {
      setLeadSaved(false);
      setShowCallback(false);
    }, 2200);
  };

  if (!selectedPlot) {
    return (
      <aside className="flex h-full flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_24px_60px_-24px_rgba(17,19,21,0.24)] ring-1 ring-black/6">
        <div className="border-b border-neutral-100 px-6 pt-6 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[#111315]">
              Select a plot
            </h2>
            <span className="text-xs font-medium tabular-nums text-neutral-400">
              {availablePlots.length} open
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-neutral-500">
            Tap a plot on the layout or pick one below to view pricing and specs.
          </p>
        </div>

        {availablePlots.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
              <Compass className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="mt-4 text-sm font-semibold text-[#111315]">
              No matching available plots
            </p>
            <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-neutral-400">
              Switch back to Available or widen your filters above to browse open units.
            </p>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-neutral-100 overflow-y-auto px-3 py-2">
            {availablePlots.map((plot) => (
              <li key={plot.id}>
                <button
                  type="button"
                  onClick={() => onSelectPlot(plot.id)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-neutral-50 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-8 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: BLOCK_META[plot.block].swatch }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-sm font-bold tabular-nums text-[#111315]">
                          #{plot.id}
                        </span>
                        <span className="truncate text-[11px] font-medium text-neutral-400">
                          {BLOCK_META[plot.block].shortLabel}
                        </span>
                      </div>
                      <div className="text-[11px] tabular-nums text-neutral-500">
                        {plot.areaSqFt.toLocaleString('en-IN')} sq.ft · {plot.facing}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-display text-sm font-semibold tabular-nums text-[#111315]">
                      {formatLakhs(plot.totalPrice)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111315]" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    );
  }

  const blockMeta = BLOCK_META[selectedPlot.block];
  const statusMeta = STATUS_META[selectedPlot.status];
  const waMsg = `Hi! I am interested in Plot #${selectedPlot.id} (${blockMeta.label}) at Growth Town Phase 2, near Padalam Junction.\n• Size: ${selectedPlot.dimensions} (${selectedPlot.areaSqFt} sq.ft / ${selectedPlot.areaCents.toFixed(2)} cents)\n• Facing: ${selectedPlot.facing} (${selectedPlot.roadWidthFt} ft road)\n• Status: ${statusMeta.label}\n• Est. Price: ${formatLakhs(selectedPlot.totalPrice)} (${formatINR(selectedPlot.ratePerSqFt)}/sq.ft)\nPlease share site visit details.`;

  return (
    <aside className="flex h-full flex-col overflow-y-auto rounded-[24px] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(17,19,21,0.24)] ring-1 ring-black/6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={
                selectedPlot.status === 'available'
                  ? 'text-emerald-700'
                  : selectedPlot.status === 'booked'
                  ? 'text-amber-700'
                  : 'text-neutral-400'
              }
            >
              {statusMeta.label}
            </span>
            <span className="text-neutral-300">·</span>
            <span className="inline-flex items-center gap-1.5 text-neutral-500">
              <span
                className="h-2 w-2 rounded-full border border-black/15"
                style={{ backgroundColor: blockMeta.swatch }}
              />
              {blockMeta.label}
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.03em] tabular-nums text-[#111315]">
            Plot #{selectedPlot.id}
          </h2>
          {selectedPlot.highlight && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#4c779e]">
              <MapPin className="h-3 w-3 shrink-0" />
              {selectedPlot.highlight}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Copy share link for this plot"
            onClick={() => onSharePlot(selectedPlot.id)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-[#111315]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Close plot details"
            onClick={() => onSelectPlot(null)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-[#111315]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Clean Editorial Price Strip */}
      <div className="flex items-baseline justify-between gap-3 border-b border-neutral-100 py-4">
        <div>
          <div className="text-[11px] font-medium text-neutral-400">
            Estimated Price
          </div>
          <div className="mt-0.5 font-display text-3xl font-bold tracking-tight tabular-nums text-[#111315]">
            {formatLakhs(selectedPlot.totalPrice)}
          </div>
          <div className="mt-0.5 text-[11px] tabular-nums text-neutral-400">
            {formatINR(selectedPlot.totalPrice)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-medium text-neutral-400">
            Per sq.ft
          </div>
          <div className="mt-0.5 font-display text-base font-bold tabular-nums text-[#111315]">
            {formatINR(selectedPlot.ratePerSqFt)}
          </div>
          {(selectedPlot.isCorner || selectedPlot.isMainRoad) && (
            <div className="mt-1 text-[11px] font-medium text-[#4c779e]">
              {selectedPlot.isCorner ? 'Corner' : ''}
              {selectedPlot.isCorner && selectedPlot.isMainRoad ? ' · ' : ''}
              {selectedPlot.isMainRoad ? 'Main Road' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Clean Hairline Spec Rows */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-neutral-100 py-4 text-xs">
        <div>
          <dt className="text-neutral-400">Dimensions</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[#111315]">
            {selectedPlot.dimensions}
          </dd>
        </div>
        <div>
          <dt className="text-neutral-400">Area</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[#111315]">
            {selectedPlot.areaSqFt.toLocaleString('en-IN')} sq.ft
            <span className="ml-1 text-[11px] font-normal text-neutral-400">
              ({selectedPlot.areaCents.toFixed(2)}¢)
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-neutral-400">Facing</dt>
          <dd className="mt-0.5 text-sm font-semibold text-[#111315]">
            {selectedPlot.facing}
          </dd>
        </div>
        <div>
          <dt className="text-neutral-400">Road Width</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[#111315]">
            {selectedPlot.roadWidthFt} ft
            {selectedPlot.secondaryRoadWidthFt
              ? ` × ${selectedPlot.secondaryRoadWidthFt} ft`
              : ''}
          </dd>
        </div>
      </dl>

      {/* Primary Actions */}
      <div className="mt-4 space-y-2">
        <a
          href={buildWhatsAppUrl(PROJECT_INFO.whatsappNumber, waMsg)}
          onClick={() =>
            trackEvent('click_whatsapp', {
              button_location: 'plot_detail_panel',
              plot_number: selectedPlot.id,
              plot_size_sqft: selectedPlot.areaSqFt,
              block: selectedPlot.block,
              facing: selectedPlot.facing,
              price_inr: selectedPlot.totalPrice,
              availability: selectedPlot.status,
            })
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800 active:scale-[0.99] sm:min-h-0"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          Enquire on WhatsApp
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowCallback((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f3f4f6] px-3 py-2 text-xs font-medium text-[#111315] transition hover:bg-neutral-200"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Site Visit
          </button>
          <button
            type="button"
            onClick={onToggleDreamHome}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition ${
              showDreamHome
                ? 'bg-[#4c779e] text-white'
                : 'bg-[#f3f4f6] text-[#111315] hover:bg-neutral-200'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            {showDreamHome ? 'Hide Villa' : '3D Villa'}
          </button>
        </div>
      </div>

      {/* Inline Callback Form */}
      {showCallback && (
        <form
          onSubmit={handleLeadSubmit}
          className="mt-3 rounded-2xl bg-neutral-50 p-3.5 ring-1 ring-neutral-200/70"
        >
          {leadSaved ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" />
              Saved! Our team will contact you about Plot #{selectedPlot.id}.
            </div>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                required
                placeholder="Your name"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[16px] text-[#111315] outline-none focus:border-[#111315] sm:py-2 sm:text-xs"
              />
              <input
                type="tel"
                required
                placeholder="Mobile number (WhatsApp)"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[16px] text-[#111315] outline-none focus:border-[#111315] sm:py-2 sm:text-xs"
              />
              <input
                type="text"
                placeholder="Preferred visit date (optional)"
                value={leadNote}
                onChange={(e) => setLeadNote(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[16px] text-[#111315] outline-none focus:border-[#111315] sm:py-2 sm:text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#111315] py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                Save Enquiry for Plot #{selectedPlot.id}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Collapsible EMI Estimator */}
      <div className="mt-3 border-t border-neutral-100 pt-3">
        <button
          type="button"
          onClick={() => setShowEmi((v) => !v)}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-neutral-600 transition hover:text-[#111315]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Calculator className="h-3.5 w-3.5 text-neutral-400" />
            EMI Estimator
            <ChevronDown
              className={`h-3.5 w-3.5 text-neutral-400 transition-transform ${showEmi ? 'rotate-180' : ''}`}
            />
          </span>
          <span className="font-semibold tabular-nums text-[#111315]">
            {formatINR(Math.round(emiValue))}/mo
          </span>
        </button>
        {showEmi && (
          <div className="mt-2 space-y-2.5 rounded-xl bg-neutral-50 p-3.5 text-xs">
            <label className="block">
              <div className="flex justify-between text-neutral-500">
                <span>Down Payment</span>
                <span className="font-semibold tabular-nums text-[#111315]">
                  {downPct}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={70}
                step={5}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                className="mt-1 w-full accent-[#111315]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-neutral-500">
                <span>Interest Rate</span>
                <span className="font-semibold tabular-nums text-[#111315]">
                  {ratePct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={7}
                max={14}
                step={0.5}
                value={ratePct}
                onChange={(e) => setRatePct(Number(e.target.value))}
                className="mt-1 w-full accent-[#111315]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-neutral-500">
                <span>Tenure</span>
                <span className="font-semibold tabular-nums text-[#111315]">
                  {tenureYrs} yrs
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={20}
                step={1}
                value={tenureYrs}
                onChange={(e) => setTenureYrs(Number(e.target.value))}
                className="mt-1 w-full accent-[#111315]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Subtle Bottom Status Switcher */}
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
          <span className="text-[11px] font-medium text-neutral-400">Status</span>
          <div className="flex items-center gap-1">
            {(['available', 'booked', 'sold'] as PlotStatus[]).map((st) => {
              const active = selectedPlot.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeStatus(selectedPlot.id, st)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#111315] text-white'
                      : 'text-neutral-500 hover:bg-neutral-100 hover:text-[#111315]'
                  }`}
                >
                  {STATUS_META[st].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
