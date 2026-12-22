import { useState } from 'react';
import { Download, RotateCcw, SlidersHorizontal, Users, X } from 'lucide-react';
import type { BlockRates, LeadRecord, PlotBlock, PlotEnriched, PlotStatus } from '../types';
import { BLOCK_META, STATUS_META, formatINR } from '../utils/format';

interface PromoterPanelModalProps {
  open: boolean;
  onClose: () => void;
  plots: PlotEnriched[];
  blockRates: BlockRates;
  leads: LeadRecord[];
  onUpdateRate: (block: PlotBlock, rate: number) => void;
  onUpdateStatus: (id: number, status: PlotStatus) => void;
  onResetDefaults: () => void;
}

export function PromoterPanelModal({
  open,
  onClose,
  plots,
  blockRates,
  leads,
  onUpdateRate,
  onUpdateStatus,
  onResetDefaults,
}: PromoterPanelModalProps) {
  const [tab, setTab] = useState<'plots' | 'rates' | 'leads'>('plots');
  const [search, setSearch] = useState('');

  if (!open) return null;

  const filteredPlots = plots.filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(p.id).includes(q) ||
      p.block.toLowerCase().includes(q) ||
      p.status.includes(q) ||
      p.facing.toLowerCase().includes(q)
    );
  });

  const exportLeadsCsv = () => {
    const header = 'Date,Plot,Name,Phone,Email,Note\n';
    const rows = leads
      .map((l) =>
        [
          new Date(l.createdAt).toISOString(),
          l.plotId ?? 'General',
          `"${l.name.replace(/"/g, '""')}"`,
          `"${l.phone}"`,
          `"${(l.email ?? '').replace(/"/g, '""')}"`,
          `"${l.note.replace(/"/g, '""')}"`,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'growth-town-phase2-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Promoter Panel (Live Demo)
              </h3>
              <p className="text-xs text-slate-500">
                Change plot status, rates per sq.ft & review callback leads — updates 3D map instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('plots')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'plots'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Plot Status ({plots.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('rates')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'rates'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Block Rates (₹/sq.ft)
            </button>
            <button
              type="button"
              onClick={() => setTab('leads')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'leads'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Leads ({leads.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to Brochure
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'plots' && (
            <div>
              <input
                type="text"
                placeholder="Search by plot #, block (A-BLOCK / PREMIUM), facing, or status…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mb-3 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {filteredPlots.slice(0, 176).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-12 font-display text-sm font-bold text-slate-900">
                        #{p.id}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${BLOCK_META[p.block].badgeClass}`}
                      >
                        {BLOCK_META[p.block].shortLabel}
                      </span>
                      <span className="text-slate-500">
                        {p.areaSqFt} sq.ft · {p.facing}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['available', 'booked', 'sold'] as PlotStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdateStatus(p.id, st)}
                          className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                            p.status === st
                              ? STATUS_META[st].activeClass
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {STATUS_META[st].label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'rates' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map((b) => (
                <div
                  key={b}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: BLOCK_META[b].swatch }}
                    />
                    <span className="font-display text-sm font-bold text-slate-900">
                      {BLOCK_META[b].label}
                    </span>
                  </div>
                  <label className="mt-3 block text-xs text-slate-600">
                    Rate per sq.ft (₹)
                    <input
                      type="number"
                      min={500}
                      max={15000}
                      step={10}
                      value={blockRates[b]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val > 0) onUpdateRate(b, val);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-emerald-500"
                    />
                  </label>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Example 900 sq.ft plot: {formatINR(blockRates[b] * 900)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'leads' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs text-slate-600">
                  Stored locally in this browser for demo purposes.
                </p>
                {leads.length > 0 && (
                  <button
                    type="button"
                    onClick={exportLeadsCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                )}
              </div>
              {leads.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                  No callback enquiries yet. Select any plot and submit the callback form to test.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {leads.map((lead) => (
                    <div key={lead.id} className="flex items-start justify-between gap-3 p-3.5 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">
                          {lead.name} ·{' '}
                          <span className="text-emerald-700">{lead.phone}</span>
                          {lead.email ? (
                            <span className="font-normal text-slate-500">
                              {' '}· {lead.email}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 text-slate-600">
                          {lead.plotId ? `Plot #${lead.plotId}` : 'General enquiry'}
                          {lead.note ? ` — ${lead.note}` : ''}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(lead.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
