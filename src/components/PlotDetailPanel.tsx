import { useMemo, useState } from 'react';
import {
  Calculator,
  Check,
  ChevronDown,
  FileImage,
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
  onOpenBrochure: () => void;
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
  onOpenBrochure,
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
      <aside className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(20,33,28,0.05)]">
        <div className="border-b border-stone-100 pb-4">
          <div className="text-[10px] font-bold tracking-[0.12em] text-[#145a3e] uppercase">
            Plot Inspector
          </div>
          <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#131e19]">
            Select plot
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            Tap any plot on the 3D layout to fly in and inspect dimensions,
            road facing, and price.
          </p>
        </div>

        <div className="mt-4 flex flex-1 flex-col min-h-0">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-stone-500 uppercase">
              Available ({availablePlots.length})
            </span>
            <span className="text-[11px] font-medium text-[#145a3e]">
              Tap to focus
            </span>
          </div>
          <div className="grid max-h-[300px] grid-cols-4 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6 lg:max-h-[calc(100vh-390px)] lg:grid-cols-4">
            {availablePlots.map((plot) => (
              <button
                key={plot.id}
                type="button"
                onClick={() => onSelectPlot(plot.id)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#faf9f6] px-2 py-1.5 text-xs font-semibold tabular-nums text-[#131e19] transition hover:border-[#145a3e] hover:bg-[#f0f6f3] active:scale-95"
                title={`${BLOCK_META[plot.block].label} · ${plot.facing} facing · ${formatLakhs(plot.totalPrice)}`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-sm border border-black/15"
                  style={{ backgroundColor: BLOCK_META[plot.block].swatch }}
                />
                <span>{plot.id}</span>
              </button>
            ))}
            {availablePlots.length === 0 && (
              <p className="col-span-full py-4 text-center text-xs text-stone-500">
                No available plots match your current filters.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-stone-200/80 bg-[#f8f6f1] p-3.5 text-xs">
          <div className="font-semibold text-[#131e19]">
            Site visit & brochure
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-stone-600">
            Free cab pickup from Padalam Junction or Chengalpattu station.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenBrochure}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#131e19] transition hover:bg-stone-50"
            >
              <FileImage className="h-3.5 w-3.5 text-[#145a3e]" />
              Brochure
            </button>
            <a
              href={buildWhatsAppUrl(
                PROJECT_INFO.whatsappNumber,
                `Hi, I am interested in Growth Town Phase 2 plots near Padalam Junction. Please share available plot details and price sheet.`
              )}
              onClick={() =>
                trackEvent('click_whatsapp', { button_location: 'plot_inspector_empty' })
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#145a3e] px-2.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[#0f4831]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              WhatsApp
            </a>
          </div>
        </div>
      </aside>
    );
  }

  const blockMeta = BLOCK_META[selectedPlot.block];
  const statusMeta = STATUS_META[selectedPlot.status];
  const waMsg = `Hi! I am interested in Plot #${selectedPlot.id} (${blockMeta.label}) at Growth Town Phase 2, near Padalam Junction.\n• Size: ${selectedPlot.dimensions} (${selectedPlot.areaSqFt} sq.ft / ${selectedPlot.areaCents.toFixed(2)} cents)\n• Facing: ${selectedPlot.facing} (${selectedPlot.roadWidthFt} ft road)\n• Status: ${statusMeta.label}\n• Est. Price: ${formatLakhs(selectedPlot.totalPrice)} (${formatINR(selectedPlot.ratePerSqFt)}/sq.ft)\nPlease share site visit details.`;

  return (
    <aside className="flex h-full flex-col overflow-y-auto rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(20,33,28,0.05)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#faf9f6] px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
              <span
                className="h-2 w-2 rounded-sm border border-black/15"
                style={{ backgroundColor: blockMeta.swatch }}
              />
              {blockMeta.label}
            </span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight tabular-nums text-[#131e19]">
            Plot #{selectedPlot.id}
          </h2>
          {selectedPlot.highlight && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#145a3e]">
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
            className="rounded-lg border border-stone-200 p-2 text-stone-500 transition hover:bg-stone-50 hover:text-[#131e19]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Close plot details"
            onClick={() => onSelectPlot(null)}
            className="rounded-lg border border-stone-200 p-2 text-stone-500 transition hover:bg-stone-50 hover:text-[#131e19]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Price Ledger */}
      <div className="mt-3.5 rounded-xl border border-stone-200/90 bg-[#f8f6f1] p-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold tracking-[0.1em] text-stone-500 uppercase">
              Estimated Price
            </div>
            <div className="mt-0.5 font-display text-3xl font-extrabold tracking-tight tabular-nums text-[#131e19]">
              {formatLakhs(selectedPlot.totalPrice)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold tracking-[0.1em] text-stone-500 uppercase">
              Rate / sq.ft
            </div>
            <div className="mt-0.5 text-base font-bold tabular-nums text-[#145a3e]">
              {formatINR(selectedPlot.ratePerSqFt)}
            </div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-2 text-[11px] text-stone-600 tabular-nums">
          <span>{formatINR(selectedPlot.totalPrice)}</span>
          <div className="flex items-center gap-1.5">
            {selectedPlot.isCorner && (
              <span className="rounded bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                Corner
              </span>
            )}
            {selectedPlot.isMainRoad && (
              <span className="rounded bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                {selectedPlot.secondaryRoadWidthFt
                  ? `${Math.max(selectedPlot.roadWidthFt, selectedPlot.secondaryRoadWidthFt)} ft Road`
                  : `${selectedPlot.roadWidthFt} ft Road`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Hairline 2×2 Architectural Spec Table */}
      <div className="mt-3 grid grid-cols-2 divide-x divide-y divide-stone-200/80 overflow-hidden rounded-xl border border-stone-200/90 bg-white">
        <div className="p-3">
          <div className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
            Dimensions
          </div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-[#131e19]">
            {selectedPlot.dimensions}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
            Area
          </div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-[#131e19]">
            {selectedPlot.areaSqFt.toLocaleString('en-IN')} sq.ft
          </div>
          <div className="text-[11px] tabular-nums text-stone-500">
            {selectedPlot.areaCents.toFixed(2)} cents
          </div>
        </div>
        <div className="p-3">
          <div className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
            Facing
          </div>
          <div className="mt-0.5 text-sm font-bold text-[#131e19]">
            {selectedPlot.facing}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
            Road Width
          </div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-[#131e19]">
            {selectedPlot.roadWidthFt} ft
            {selectedPlot.secondaryRoadWidthFt
              ? ` × ${selectedPlot.secondaryRoadWidthFt} ft`
              : ''}
          </div>
        </div>
      </div>

      {/* 3D Dream Home Preview */}
      <button
        type="button"
        onClick={onToggleDreamHome}
        className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
          showDreamHome
            ? 'border-[#b5893a] bg-amber-50/70 text-amber-950'
            : 'border-stone-200 bg-[#faf9f6] text-[#131e19] hover:border-stone-300 hover:bg-stone-100/70'
        }`}
      >
        <Home className="h-4 w-4" />
        {showDreamHome ? 'Hide 3D Dream Home' : 'Preview 3D Villa on This Plot'}
      </button>

      {/* Primary WhatsApp + Callback Actions */}
      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#145a3e] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f4831] active:scale-[0.99]"
        >
          <WhatsAppIcon className="h-4.5 w-4.5 shrink-0" />
          Enquire on WhatsApp
        </a>
        <button
          type="button"
          onClick={() => setShowCallback((v) => !v)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#131e19] transition hover:bg-stone-50"
        >
          <PhoneCall className="h-3.5 w-3.5 text-[#145a3e]" />
          Request Callback / Site Visit
        </button>
      </div>

      {/* Inline Callback Form */}
      {showCallback && (
        <form
          onSubmit={handleLeadSubmit}
          className="mt-2.5 rounded-xl border border-stone-200 bg-[#f8f6f1] p-3"
        >
          {leadSaved ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#145a3e]">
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
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-[#131e19] outline-none focus:border-[#145a3e]"
              />
              <input
                type="tel"
                required
                placeholder="Mobile number (WhatsApp)"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-[#131e19] outline-none focus:border-[#145a3e]"
              />
              <input
                type="text"
                placeholder="Preferred visit date / note (optional)"
                value={leadNote}
                onChange={(e) => setLeadNote(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-[#131e19] outline-none focus:border-[#145a3e]"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#131e19] py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
              >
                Save Enquiry for Plot #{selectedPlot.id}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Collapsible EMI Calculator */}
      <div className="mt-2.5 rounded-xl border border-stone-200/80 bg-[#faf9f6]">
        <button
          type="button"
          onClick={() => setShowEmi((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-stone-700"
        >
          <span className="inline-flex items-center gap-1.5">
            <Calculator className="h-3.5 w-3.5 text-stone-500" />
            EMI Estimator
            <ChevronDown
              className={`h-3.5 w-3.5 text-stone-400 transition-transform ${showEmi ? 'rotate-180' : ''}`}
            />
          </span>
          <span className="font-bold tabular-nums text-[#145a3e]">
            {formatINR(Math.round(emiValue))}/mo
          </span>
        </button>
        {showEmi && (
          <div className="space-y-2.5 border-t border-stone-200/70 p-3.5 text-xs">
            <label className="block">
              <div className="flex justify-between text-stone-600">
                <span>Down Payment</span>
                <span className="font-semibold tabular-nums text-[#131e19]">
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
                className="mt-1 w-full accent-[#145a3e]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-stone-600">
                <span>Interest Rate</span>
                <span className="font-semibold tabular-nums text-[#131e19]">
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
                className="mt-1 w-full accent-[#145a3e]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-stone-600">
                <span>Tenure</span>
                <span className="font-semibold tabular-nums text-[#131e19]">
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
                className="mt-1 w-full accent-[#145a3e]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Subtle Live Promoter Status Switcher */}
      <div className="mt-auto pt-3.5">
        <div className="border-t border-stone-100 pt-3">
          <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
            Quick Status Update
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['available', 'booked', 'sold'] as PlotStatus[]).map((st) => {
              const active = selectedPlot.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeStatus(selectedPlot.id, st)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? STATUS_META[st].activeClass
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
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
