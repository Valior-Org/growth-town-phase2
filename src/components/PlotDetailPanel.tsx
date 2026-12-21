import { useMemo, useState } from 'react';
import {
  Calculator,
  Check,
  Compass,
  FileImage,
  Home,
  MessageCircle,
  PhoneCall,
  Route,
  Ruler,
  Share2,
  Sparkles,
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
      <aside className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
              Plot select pannunga
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              3D map-la edhavadhu plot-ah click pannunga, camera andha plot-ku
              poyidum. Size, facing, price ellam inga varum.
            </p>
          </div>
        </div>

        <div className="mt-5 flex-1">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
              Available plots ({availablePlots.length})
            </span>
            <span className="text-[11px] font-medium text-emerald-700">
              Tap to fly
            </span>
          </div>
          <div className="flex max-h-[360px] flex-wrap gap-1.5 overflow-y-auto pr-1 lg:max-h-[calc(100vh-370px)]">
            {availablePlots.map((plot) => (
              <button
                key={plot.id}
                type="button"
                onClick={() => onSelectPlot(plot.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition hover:brightness-95 active:scale-95 ${BLOCK_META[plot.block].badgeClass}`}
                title={`${BLOCK_META[plot.block].label} · ${plot.facing} facing`}
              >
                <span
                  className="h-2 w-2 rounded-sm border border-black/15"
                  style={{ backgroundColor: BLOCK_META[plot.block].swatch }}
                />
                #{plot.id}
              </button>
            ))}
            {availablePlots.length === 0 && (
              <p className="text-xs text-slate-500">
                No available plots match your current filter.
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600">
          <div className="font-semibold text-slate-800">Need help choosing?</div>
          <p className="mt-0.5 leading-relaxed">
            Get instant brochure, corner plot pricing & free site visit pickup
            from Padalam Junction.
          </p>
          <div className="mt-2.5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenBrochure}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <FileImage className="h-4 w-4 text-emerald-700" />
              View Growth Town Brochure
            </button>
            <a
              href={buildWhatsAppUrl(
                PROJECT_INFO.whatsappNumber,
                `Hi, I am interested in Growth Town Phase 2 plots near Padalam Junction. Please share available plot details and price sheet.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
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
    <aside className="flex h-full flex-col overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${blockMeta.badgeClass}`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: blockMeta.swatch }}
              />
              {blockMeta.label}
            </span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Plot #{selectedPlot.id}
          </h2>
          {selectedPlot.highlight && (
            <p className="mt-0.5 text-xs font-medium text-emerald-700">
              {selectedPlot.highlight}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Copy share link for this plot"
            onClick={() => onSharePlot(selectedPlot.id)}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Close plot details"
            onClick={() => onSelectPlot(null)}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Price banner */}
      <div className="mt-4 rounded-xl bg-gradient-to-br from-slate-900 to-emerald-950 p-4 text-white">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium tracking-wider text-emerald-200 uppercase">
              Total Estimated Price
            </div>
            <div className="mt-0.5 font-display text-3xl font-extrabold tracking-tight">
              {formatLakhs(selectedPlot.totalPrice)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-300">Rate / sq.ft</div>
            <div className="text-sm font-bold text-emerald-300">
              {formatINR(selectedPlot.ratePerSqFt)}
            </div>
          </div>
        </div>
        <div className="mt-2 text-[11px] text-slate-300">
          {formatINR(selectedPlot.totalPrice)} · Indicative brochure rate
        </div>
      </div>

      {/* Tags */}
      {(selectedPlot.isCorner || selectedPlot.isMainRoad) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {selectedPlot.isCorner && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
              Corner Plot
            </span>
          )}
          {selectedPlot.isMainRoad && (
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 ring-1 ring-indigo-200/80">
              {selectedPlot.secondaryRoadWidthFt
                ? `${Math.max(selectedPlot.roadWidthFt, selectedPlot.secondaryRoadWidthFt)} ft Main Road`
                : `${selectedPlot.roadWidthFt} ft Main Road`}
            </span>
          )}
        </div>
      )}

      {/* Key metrics grid */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Ruler className="h-3.5 w-3.5 text-slate-400" />
            Dimensions
          </div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {selectedPlot.dimensions}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="text-[11px] font-medium text-slate-500">Plot Area</div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {selectedPlot.areaSqFt.toLocaleString('en-IN')} sq.ft
          </div>
          <div className="text-[11px] text-slate-500">
            {selectedPlot.areaCents.toFixed(2)} cents
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Compass className="h-3.5 w-3.5 text-slate-400" />
            Facing
          </div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {selectedPlot.facing} facing
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Route className="h-3.5 w-3.5 text-slate-400" />
            Road Width
          </div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {selectedPlot.roadWidthFt} ft
            {selectedPlot.secondaryRoadWidthFt
              ? ` × ${selectedPlot.secondaryRoadWidthFt} ft`
              : ''}
          </div>
        </div>
      </div>

      {/* Dream Home 3D preview toggle */}
      <button
        type="button"
        onClick={onToggleDreamHome}
        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
          showDreamHome
            ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-sm'
            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
        }`}
      >
        <Home className="h-4 w-4" />
        {showDreamHome ? 'Hide 3D Dream Home' : 'See a house on this plot (Dream Home)'}
      </button>

      {/* Primary WhatsApp + Callback CTAs */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <a
          href={buildWhatsAppUrl(PROJECT_INFO.whatsappNumber, waMsg)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
        >
          <MessageCircle className="h-4 w-4" />
          Enquire on WhatsApp
        </a>
        <button
          type="button"
          onClick={() => setShowCallback((v) => !v)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100/70"
        >
          <PhoneCall className="h-4 w-4" />
          Request Callback / Site Visit
        </button>
      </div>

      {/* Inline Callback Form */}
      {showCallback && (
        <form
          onSubmit={handleLeadSubmit}
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5"
        >
          {leadSaved ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <Check className="h-4 w-4" />
              Saved! Our team will call you about Plot #{selectedPlot.id}.
            </div>
          ) : (
            <div className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Your name"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <input
                type="tel"
                required
                placeholder="Mobile number (WhatsApp)"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <input
                type="text"
                placeholder="Preferred visit date / note (optional)"
                value={leadNote}
                onChange={(e) => setLeadNote(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                Save Enquiry for Plot #{selectedPlot.id}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Collapsible EMI Calculator */}
      <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setShowEmi((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700"
        >
          <span className="inline-flex items-center gap-1.5">
            <Calculator className="h-3.5 w-3.5 text-slate-500" />
            EMI Estimator
          </span>
          <span className="font-bold text-emerald-700">
            {formatINR(Math.round(emiValue))}/mo
          </span>
        </button>
        {showEmi && (
          <div className="space-y-2.5 border-t border-slate-200/70 p-3.5 text-xs">
            <label className="block">
              <div className="flex justify-between text-slate-600">
                <span>Down Payment</span>
                <span className="font-semibold text-slate-900">{downPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={70}
                step={5}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-slate-600">
                <span>Interest Rate</span>
                <span className="font-semibold text-slate-900">{ratePct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={7}
                max={14}
                step={0.5}
                value={ratePct}
                onChange={(e) => setRatePct(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-slate-600">
                <span>Tenure</span>
                <span className="font-semibold text-slate-900">{tenureYrs} yrs</span>
              </div>
              <input
                type="range"
                min={3}
                max={20}
                step={1}
                value={tenureYrs}
                onChange={(e) => setTenureYrs(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </label>
          </div>
        )}
      </div>

      {/* Subtle Live Promoter Status Switcher (Showcases Manai3D one-tap update) */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          Live Status Toggle (Demo)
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
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {STATUS_META[st].label}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
