import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  FileText,
  Filter,
  Layers,
  Phone,
  RotateCw,
  Search,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { PLOTS } from './data/layoutData';
import { PROJECT_INFO } from './data/locationData';
import type {
  BlockRates,
  ColorMode,
  GraphicsMode,
  LeadRecord,
  LightingMode,
  PlotBlock,
  PlotEnriched,
  PlotFacing,
  PlotStatus,
  ViewMode,
} from './types';
import {
  BLOCK_META,
  STATUS_META,
  buildWhatsAppUrl,
  formatLakhs,
} from './utils/format';
import { trackEvent } from './utils/analytics';
import { LayoutMap2D } from './components/LayoutMap2D';
import { PlotDetailPanel } from './components/PlotDetailPanel';
import { AmenitiesSection } from './components/AmenitiesSection';
import { CorridorGuideSection } from './components/CorridorGuideSection';
import { LocationSection } from './components/LocationSection';
import { FaqAndDisclosure } from './components/FaqAndDisclosure';
import { SeoHead } from './components/SeoHead';
import { StructuredData } from './components/StructuredData';
import { BrochureModal } from './components/BrochureModal';
import { PromoterPanelModal } from './components/PromoterPanelModal';
import { WhatsAppIcon } from './components/WhatsAppIcon';

const LayoutScene3D = lazy(() =>
  import('./components/LayoutScene3D').then((m) => ({ default: m.LayoutScene3D }))
);

const STORAGE_STATUS_KEY = 'gt_p2_status_overrides_v3';
const STORAGE_RATES_KEY = 'gt_p2_block_rates_v2';
const STORAGE_LEADS_KEY = 'gt_p2_leads_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [statusOverrides, setStatusOverrides] = useState<Record<number, PlotStatus>>(
    () => loadJson(STORAGE_STATUS_KEY, {})
  );
  const [blockRates, setBlockRates] = useState<BlockRates>(() =>
    loadJson(STORAGE_RATES_KEY, PROJECT_INFO.defaultRates)
  );
  const [leads, setLeads] = useState<LeadRecord[]>(() =>
    loadJson(STORAGE_LEADS_KEY, [])
  );

  // Single unified filter state — defaults to Available plots
  const [activeStatuses, setActiveStatuses] = useState<Set<PlotStatus>>(
    () => new Set(['available'])
  );
  const [selectedBlock, setSelectedBlock] = useState<PlotBlock | 'ALL'>('ALL');
  const [selectedFacing, setSelectedFacing] = useState<PlotFacing | 'ALL'>('ALL');
  const [mainRoadOnly, setMainRoadOnly] = useState(false);
  const [cornerOnly, setCornerOnly] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Enriched plots combining exact PDF geometry/areas + live status + live rate/price
  const enrichedPlots: PlotEnriched[] = useMemo(() => {
    return PLOTS.map((p) => {
      const status = statusOverrides[p.id] ?? p.defaultStatus;
      const ratePerSqFt = blockRates[p.block];
      const totalPrice = Math.round(p.areaSqFt * ratePerSqFt);
      return {
        ...p,
        status,
        ratePerSqFt,
        totalPrice,
        areaCents: p.areaSqFt / 435.6,
      };
    });
  }, [statusOverrides, blockRates]);

  const maxPlotPrice = useMemo(
    () => Math.ceil(Math.max(...enrichedPlots.map((p) => p.totalPrice)) / 100000) * 100000,
    [enrichedPlots]
  );
  const [budgetCap, setBudgetCap] = useState<number>(maxPlotPrice);

  useEffect(() => {
    setBudgetCap((prev) => (prev > maxPlotPrice || prev === 0 ? maxPlotPrice : prev));
  }, [maxPlotPrice]);

  // 3D viewport controls
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const qp = new URLSearchParams(window.location.search).get('plot');
      if (qp) {
        const parsed = Number(qp);
        if (PLOTS.some((p) => p.id === parsed)) return parsed;
      }
    }
    return null;
  });
  const [viewMode, setViewMode] = useState<ViewMode>('aerial');
  const [mapEngine, setMapEngine] = useState<'3d' | '2d'>('3d');
  const [viewTrigger, setViewTrigger] = useState(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [colorMode, setColorMode] = useState<ColorMode>('status');
  const [autoRotate, setAutoRotate] = useState(false);
  const [graphicsMode, setGraphicsMode] = useState<GraphicsMode>('auto');
  const [showDreamHome, setShowDreamHome] = useState(false);
  const [compassYaw, setCompassYaw] = useState(0);

  // Modals & toast
  const [brochureOpen, setBrochureOpen] = useState(false);
  const [promoterOpen, setPromoterOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  // Sync URL query param when selecting a plot
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedPlotId !== null) {
      url.searchParams.set('plot', String(selectedPlotId));
    } else {
      url.searchParams.delete('plot');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedPlotId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATUS_KEY, JSON.stringify(statusOverrides));
    } catch {
      /* ignore */
    }
  }, [statusOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RATES_KEY, JSON.stringify(blockRates));
    } catch {
      /* ignore */
    }
  }, [blockRates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(leads));
    } catch {
      /* ignore */
    }
  }, [leads]);

  const counts = useMemo(() => {
    let available = 0;
    let booked = 0;
    let sold = 0;
    for (const p of enrichedPlots) {
      if (p.status === 'available') available += 1;
      else if (p.status === 'booked') booked += 1;
      else sold += 1;
    }
    return { total: enrichedPlots.length, available, booked, sold };
  }, [enrichedPlots]);

  const matchedIds = useMemo(() => {
    const q = searchText.trim().replace(/^#/, '');
    const set = new Set<number>();
    for (const p of enrichedPlots) {
      if (!activeStatuses.has(p.status)) continue;
      if (selectedBlock !== 'ALL' && p.block !== selectedBlock) continue;
      if (selectedFacing !== 'ALL' && p.facing !== selectedFacing) continue;
      if (mainRoadOnly && !p.isMainRoad) continue;
      if (cornerOnly && !p.isCorner) continue;
      if (p.totalPrice > budgetCap) continue;
      if (q && !String(p.id).includes(q)) continue;
      set.add(p.id);
    }
    return set;
  }, [
    enrichedPlots,
    activeStatuses,
    selectedBlock,
    selectedFacing,
    mainRoadOnly,
    cornerOnly,
    budgetCap,
    searchText,
  ]);

  const selectedPlot = useMemo(
    () => (selectedPlotId !== null ? enrichedPlots.find((p) => p.id === selectedPlotId) ?? null : null),
    [enrichedPlots, selectedPlotId]
  );

  const availableMatchingPlots = useMemo(
    () => enrichedPlots.filter((p) => p.status === 'available' && matchedIds.has(p.id)),
    [enrichedPlots, matchedIds]
  );

  const toggleStatusFilter = (st: PlotStatus) => {
    setActiveStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(st)) {
        if (next.size === 1) return prev;
        next.delete(st);
      } else {
        next.add(st);
      }
      trackEvent('apply_plot_filter', {
        filter_type: 'status',
        filter_value: [...next].sort().join(','),
        button_location: 'unified_filter_bar',
      });
      return next;
    });
  };

  const handleSelectPlot = useCallback(
    (id: number | null) => {
      setSelectedPlotId(id);
      if (id !== null) {
        const plot = enrichedPlots.find((p) => p.id === id);
        if (plot) {
          const plotParams = {
            plot_number: id,
            plot_size_sqft: plot.areaSqFt,
            block: plot.block,
            facing: plot.facing,
            price_inr: plot.totalPrice,
            availability: plot.status,
          };
          trackEvent('select_plot', plotParams);
          trackEvent('view_plot_details', plotParams);
        }
      }
    },
    [enrichedPlots]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = Number(searchText.trim().replace('#', ''));
    if (Number.isInteger(cleaned) && PLOTS.some((p) => p.id === cleaned)) {
      trackEvent('search_plot', {
        plot_number: cleaned,
        search_found: true,
        button_location: 'unified_filter_bar',
      });
      handleSelectPlot(cleaned);
    } else {
      trackEvent('search_plot', {
        search_found: false,
        button_location: 'unified_filter_bar',
      });
      showToast('Enter a valid plot number (1 – 176)');
    }
  };

  const handleUpdateStatus = (id: number, status: PlotStatus) => {
    setStatusOverrides((prev) => ({ ...prev, [id]: status }));
    showToast(`Plot #${id} marked as ${STATUS_META[status].label}`);
  };

  const handleUpdateRate = (block: PlotBlock, rate: number) => {
    setBlockRates((prev) => ({ ...prev, [block]: rate }));
  };

  const handleAddLead = (lead: Omit<LeadRecord, 'id' | 'createdAt'>) => {
    const record: LeadRecord = {
      ...lead,
      id: `${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setLeads((prev) => [record, ...prev]);
    const isBrochure = lead.note.toLowerCase().includes('brochure');
    trackEvent('generate_lead', {
      plot_number: lead.plotId,
      lead_source: isBrochure ? 'brochure_pdf_form' : 'callback_site_visit_form',
    });
    if (!isBrochure) {
      trackEvent('book_site_visit', {
        plot_number: lead.plotId,
        button_location: 'plot_detail_panel',
      });
    }
    showToast('Enquiry saved to Promoter Panel');
  };

  const handleResetDefaults = () => {
    setStatusOverrides({});
    setBlockRates(PROJECT_INFO.defaultRates);
    showToast('Restored brochure statuses & rates');
  };

  const handleShare = async (plotId?: number) => {
    const url = new URL(window.location.href);
    if (plotId) url.searchParams.set('plot', String(plotId));
    else url.searchParams.delete('plot');
    const str = url.toString();
    trackEvent('share_property', {
      plot_number: plotId ?? null,
      share_type: plotId ? 'single_plot' : 'full_layout',
    });
    try {
      await navigator.clipboard.writeText(str);
      showToast(plotId ? `Copied link for Plot #${plotId}` : 'Copied layout link');
    } catch {
      showToast('Copy URL from browser address bar');
    }
  };

  const triggerView = (mode: ViewMode) => {
    setViewMode(mode);
    setViewTrigger((c) => c + 1);
    setAutoRotate(false);
    if (mode === 'entrance' || mode === 'top') setShowDreamHome(false);
  };

  const extraFilterCount =
    (selectedBlock !== 'ALL' ? 1 : 0) +
    (selectedFacing !== 'ALL' ? 1 : 0) +
    (mainRoadOnly ? 1 : 0) +
    (cornerOnly ? 1 : 0) +
    (budgetCap < maxPlotPrice ? 1 : 0);

  return (
    <div className="min-h-screen bg-white text-[#111315]">
      <SeoHead
        title="Growth Town | Residential Plots for Sale in Padalam"
        description="Explore Growth Town residential plots near Padalam Junction, Chengalpattu. View current prices, available plots, interactive 3D layouts and book a site visit."
        path="/"
        modifiedTime="2026-12-24"
      />
      <StructuredData plots={enrichedPlots} />

      {/* ====================================================================
          ATMOSPHERIC SKY-STEEL HERO + FLOATING MINIMAL NAVIGATION
          Inspired by airy architectural monograph design — zero clutter
         ==================================================================== */}
      <div className="hero-atmosphere">
        <header className="mx-auto flex max-w-[1440px] items-center justify-center px-4 pt-5 pb-3 sm:px-8 sm:pt-7">
          {/* Center: Minimal Brand Wordmark + Logo */}
          <a
            href="#map-viewport"
            className="flex items-center gap-2.5 text-white drop-shadow-[0_1px_8px_rgba(17,19,21,0.18)]"
          >
            <span className="flex h-8 w-auto items-center overflow-hidden rounded-lg bg-white/95 px-1.5 shadow-sm">
              <img
                src="/growth-town-logo.png"
                alt="Growth Town – Phase 2 logo"
                width={52}
                height={34}
                className="h-6 w-auto object-contain"
              />
            </span>
            <span className="font-display text-sm font-bold tracking-tight">
              {PROJECT_INFO.brandName}{' '}
              <span className="font-medium text-white/85">{PROJECT_INFO.phase}</span>
            </span>
          </a>
        </header>

        {/* Centered Editorial Hero Headline */}
        <section className="mx-auto max-w-[1440px] px-4 pt-3 pb-5 text-center sm:px-8 sm:pt-10 sm:pb-10">
          <div className="text-[10px] font-medium tracking-[0.2em] text-white/85 uppercase sm:text-[11px]">
            Padalam Junction · GST Road (NH-32)
          </div>
          <h1 className="mx-auto mt-2 max-w-3xl font-display text-[26px] font-bold leading-[1.1] tracking-[-0.03em] text-white drop-shadow-[0_2px_18px_rgba(17,19,21,0.16)] sm:mt-3 sm:text-5xl lg:text-[54px]">
            Residential Plots for Sale in Padalam – Growth Town
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-white/90 sm:mt-3.5 sm:text-[15px]">
            More Spacious. More Serene. DTCP-approved gated villa plots designed for lasting comfort.
          </p>
        </section>

        {/* Architectural Interactive 3D / 2D Showcase Stage */}
        <main className="mx-auto max-w-[1440px] px-3 sm:px-8">
          {/* SINGLE Compact Centered Glass Search & Filter Capsule */}
          <div role="region" aria-label="Plot filters" className="mb-3 flex flex-col items-center gap-2 sm:mb-4 sm:gap-2.5">
            <div className="flex w-full max-w-full flex-col gap-1.5 rounded-2xl bg-white/94 p-1.5 shadow-[0_14px_40px_-14px_rgba(17,19,21,0.28)] ring-1 ring-black/6 backdrop-blur-xl sm:w-fit sm:flex-row sm:items-center sm:gap-0 sm:rounded-full">
              {/* Segmented Status Switch (equal 50/50 full-width tap targets on mobile) */}
              <div className="grid grid-cols-2 gap-1 sm:flex sm:items-center sm:gap-0.5 sm:pr-1">
                {(['available', 'sold'] as PlotStatus[]).map((st) => {
                  const active = activeStatuses.has(st);
                  const count = st === 'available' ? counts.available : counts.sold;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleStatusFilter(st)}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold tabular-nums transition sm:min-h-0 sm:rounded-full ${
                        active
                          ? 'bg-[#111315] text-white shadow-sm'
                          : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#111315]'
                      }`}
                    >
                      <span>{STATUS_META[st].label}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          active ? 'text-white/65' : 'text-neutral-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mx-1.5 hidden h-5 w-px bg-neutral-200 sm:block" aria-hidden="true" />

              {/* Row 2 on mobile: Search + Filters side-by-side (16px input avoids iOS auto-zoom) */}
              <div className="flex items-center gap-1.5 border-t border-neutral-100 pt-1.5 sm:border-t-0 sm:pt-0">
                <form onSubmit={handleSearchSubmit} className="relative flex flex-1 items-center sm:w-40 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Plot # (1–176)"
                    aria-label="Search plot number"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl bg-neutral-50 py-2 pr-3 pl-8 text-[16px] font-medium text-[#111315] outline-none placeholder:text-neutral-400 focus:bg-neutral-100/80 sm:min-h-0 sm:rounded-full sm:bg-transparent sm:text-xs sm:focus:bg-neutral-100/70"
                  />
                </form>

                <div className="mx-1.5 hidden h-5 w-px bg-neutral-200 sm:block" aria-hidden="true" />

                <button
                  type="button"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((v) => !v)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:min-h-0 sm:rounded-full sm:px-3.5 ${
                    filtersOpen || extraFilterCount > 0
                      ? 'bg-[#4c779e] text-white shadow-sm'
                      : 'bg-neutral-100 text-[#111315] hover:bg-neutral-200 sm:bg-transparent sm:hover:bg-neutral-100'
                  }`}
                >
                  {filtersOpen ? <X className="h-3.5 w-3.5" /> : <Filter className="h-3.5 w-3.5" />}
                  <span>Filters</span>
                  {extraFilterCount > 0 && (
                    <span className="rounded-full bg-white/25 px-1.5 text-[10px] font-bold tabular-nums">
                      {extraFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Centered Glass Filter Sheet */}
            {filtersOpen && (
              <div className="flex w-full max-w-3xl flex-wrap items-center justify-center gap-2 rounded-2xl bg-white/95 px-4 py-3 shadow-[0_14px_40px_-14px_rgba(17,19,21,0.22)] ring-1 ring-black/6 backdrop-blur-xl">
                <select
                  aria-label="Filter by block"
                  value={selectedBlock}
                  onChange={(e) => {
                    const val = e.target.value as PlotBlock | 'ALL';
                    setSelectedBlock(val);
                    trackEvent('apply_plot_filter', {
                      filter_type: 'block',
                      filter_value: val,
                      button_location: 'unified_filter_bar',
                    });
                  }}
                  className="rounded-full border border-neutral-200 bg-[#fafafa] px-3 py-1.5 text-xs font-medium text-[#111315] outline-none focus:border-[#111315]"
                >
                  <option value="ALL">All blocks</option>
                  <option value="PREMIUM">Premium Plots</option>
                  <option value="A-BLOCK">A-Block</option>
                  <option value="B-BLOCK">B-Block</option>
                  <option value="C-BLOCK">C-Block</option>
                </select>

                <select
                  aria-label="Filter by facing"
                  value={selectedFacing}
                  onChange={(e) => {
                    const val = e.target.value as PlotFacing | 'ALL';
                    setSelectedFacing(val);
                    trackEvent('apply_plot_filter', {
                      filter_type: 'facing',
                      filter_value: val,
                      button_location: 'unified_filter_bar',
                    });
                  }}
                  className="rounded-full border border-neutral-200 bg-[#fafafa] px-3 py-1.5 text-xs font-medium text-[#111315] outline-none focus:border-[#111315]"
                >
                  <option value="ALL">All facings</option>
                  <option value="North">North facing</option>
                  <option value="South">South facing</option>
                  <option value="East">East facing</option>
                  <option value="West">West facing</option>
                </select>

                <button
                  type="button"
                  onClick={() => setMainRoadOnly((v) => !v)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    mainRoadOnly
                      ? 'border-[#111315] bg-[#111315] text-white'
                      : 'border-neutral-200 bg-[#fafafa] text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  Main road
                </button>
                <button
                  type="button"
                  onClick={() => setCornerOnly((v) => !v)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    cornerOnly
                      ? 'border-[#111315] bg-[#111315] text-white'
                      : 'border-neutral-200 bg-[#fafafa] text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  Corner plots
                </button>

                <label className="flex items-center gap-2 rounded-full border border-neutral-200 bg-[#fafafa] px-3 py-1.5 text-xs text-neutral-700">
                  <span className="whitespace-nowrap tabular-nums">
                    Up to <strong className="text-[#111315]">{formatLakhs(budgetCap)}</strong>
                  </span>
                  <input
                    type="range"
                    min={1000000}
                    max={maxPlotPrice}
                    step={50000}
                    value={budgetCap}
                    onChange={(e) => setBudgetCap(Number(e.target.value))}
                    className="w-24 accent-[#111315]"
                  />
                </label>

                <span className="ml-auto text-[11px] font-medium tabular-nums text-neutral-500">
                  {matchedIds.size} plots shown
                </span>
              </div>
            )}
          </div>

          {/* Interactive 3D / 2D Layout + Side Plot Inspector */}
          <section
            id="map-viewport"
            className="scroll-mt-20 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px]"
          >
            {/* Mobile single-line scrollable camera strip with comfortable tap targets */}
            <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 pb-0.5 sm:hidden">
              <button
                type="button"
                onClick={() => {
                  const next = mapEngine === '3d' ? '2d' : '3d';
                  setMapEngine(next);
                  trackEvent(next === '3d' ? 'switch_3d_view' : 'switch_2d_view', {
                    button_location: 'mobile_toolbar',
                  });
                }}
                className="min-h-[38px] shrink-0 rounded-full bg-[#111315] px-4 py-1.5 text-xs font-semibold text-white active:scale-95"
              >
                {mapEngine === '3d' ? '2D Plan' : '3D View'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapEngine('3d');
                  triggerView('aerial');
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  mapEngine === '3d' && viewMode === 'aerial'
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                Aerial
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapEngine('3d');
                  triggerView('top');
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  mapEngine === '3d' && viewMode === 'top'
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => {
                  setMapEngine('3d');
                  triggerView('entrance');
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  mapEngine === '3d' && viewMode === 'entrance'
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                Entrance
              </button>
              <button
                type="button"
                onClick={() => setColorMode((m) => (m === 'status' ? 'block' : 'status'))}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700"
              >
                <Layers className="h-3.5 w-3.5" />
                {colorMode === 'status' ? 'Status' : 'Blocks'}
              </button>
              <button
                type="button"
                onClick={() => setLightingMode((m) => (m === 'day' ? 'evening' : 'day'))}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  lightingMode === 'evening'
                    ? 'border-[#111315] bg-[#111315] text-amber-200'
                    : 'border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                {lightingMode === 'day' ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : (
                  <Sunset className="h-3.5 w-3.5" />
                )}
                {lightingMode === 'day' ? 'Day' : 'Evening'}
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  autoRotate
                    ? 'border-[#4c779e] bg-[#4c779e] text-white'
                    : 'border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
                Spin
              </button>
            </div>

            {/* 2D / 3D Canvas Stage (Existing 3D model untouched!) */}
            <div className="flex flex-col gap-2">
              <div className="relative h-[56vh] min-h-[360px] overflow-hidden rounded-[22px] bg-[#dfe9f2] shadow-[0_24px_60px_-24px_rgba(17,19,21,0.28)] ring-1 ring-black/6 sm:h-[64vh] sm:rounded-[24px] lg:h-[600px] xl:h-[640px]">
                {mapEngine === '2d' ? (
                  <LayoutMap2D
                    plots={enrichedPlots}
                    matchedIds={matchedIds}
                    selectedPlotId={selectedPlotId}
                    colorMode={colorMode}
                    onSelectPlot={handleSelectPlot}
                  />
                ) : (
                  <Suspense
                    fallback={
                      <LayoutMap2D
                        plots={enrichedPlots}
                        matchedIds={matchedIds}
                        selectedPlotId={selectedPlotId}
                        colorMode={colorMode}
                        onSelectPlot={handleSelectPlot}
                      />
                    }
                  >
                    <LayoutScene3D
                      key="scene-v8"
                      plots={enrichedPlots}
                      matchedIds={matchedIds}
                      selectedPlotId={selectedPlotId}
                      onSelectPlot={handleSelectPlot}
                      viewMode={viewMode}
                      viewTrigger={viewTrigger}
                      lightingMode={lightingMode}
                      colorMode={colorMode}
                      autoRotate={autoRotate}
                      onAutoRotateCancel={() => setAutoRotate(false)}
                      graphicsMode={graphicsMode}
                      showDreamHome={showDreamHome}
                      onYawChange={setCompassYaw}
                    />
                  </Suspense>
                )}

                {/* Desktop Floating Camera & Lighting Pill Toolbar */}
                <div className="pointer-events-auto absolute top-3.5 left-3.5 z-10 hidden max-w-[calc(100%-96px)] flex-wrap items-center gap-1 rounded-full border border-white/60 bg-white/90 p-1 shadow-[0_8px_24px_-8px_rgba(17,19,21,0.2)] backdrop-blur-md sm:flex">
                  <button
                    type="button"
                    onClick={() => {
                      setMapEngine('2d');
                      trackEvent('switch_2d_view', { button_location: 'desktop_toolbar' });
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      mapEngine === '2d'
                        ? 'bg-[#111315] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    2D Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapEngine('3d');
                      triggerView('aerial');
                      trackEvent('switch_3d_view', { button_location: 'desktop_toolbar' });
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      mapEngine === '3d' && viewMode === 'aerial'
                        ? 'bg-[#111315] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    3D Aerial
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapEngine('3d');
                      triggerView('top');
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      mapEngine === '3d' && viewMode === 'top'
                        ? 'bg-[#111315] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    Top
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapEngine('3d');
                      triggerView('entrance');
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      mapEngine === '3d' && viewMode === 'entrance'
                        ? 'bg-[#111315] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    Entrance
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoRotate((v) => !v)}
                    aria-label="Toggle auto rotate"
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      autoRotate
                        ? 'bg-[#4c779e] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
                    Spin
                  </button>

                  <div className="mx-0.5 h-4 w-px bg-neutral-200" />

                  <button
                    type="button"
                    onClick={() =>
                      setLightingMode((m) => (m === 'day' ? 'evening' : 'day'))
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      lightingMode === 'evening'
                        ? 'bg-[#111315] text-amber-200'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {lightingMode === 'day' ? (
                      <Sun className="h-3.5 w-3.5" />
                    ) : (
                      <Sunset className="h-3.5 w-3.5" />
                    )}
                    {lightingMode === 'day' ? 'Day' : 'Evening'}
                  </button>
                </div>

                {/* Top-Right Compass Rose + Color Mode Toggle */}
                <div className="absolute top-3.5 right-3.5 z-10 flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => triggerView('top')}
                    title="North up (Top view)"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/92 shadow-md backdrop-blur-md transition hover:scale-105"
                  >
                    <div
                      className="relative flex h-7 w-7 items-center justify-center transition-transform duration-150"
                      style={{ transform: `rotate(${-compassYaw}deg)` }}
                    >
                      <Compass className="h-6 w-6 text-neutral-400" strokeWidth={1.5} />
                      <span className="absolute -top-0.5 text-[8px] font-black text-rose-600">
                        N
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setColorMode((m) => (m === 'status' ? 'block' : 'status'))
                    }
                    className="hidden items-center gap-1.5 rounded-full border border-white/60 bg-white/92 px-3 py-1.5 text-[11px] font-semibold text-[#111315] shadow-md backdrop-blur-md transition hover:bg-white sm:inline-flex"
                  >
                    <Layers className="h-3 w-3 text-[#4c779e]" />
                    {colorMode === 'status' ? 'Status' : 'Blocks'}
                  </button>
                </div>

                {/* Desktop Bottom-Left Minimal Controls Hint + Graphics */}
                <div className="pointer-events-auto absolute bottom-3.5 left-3.5 z-10 hidden items-center gap-2 sm:flex">
                  <div className="rounded-full bg-[#111315]/75 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                    Drag: orbit · Right-drag / WASD: move · Scroll: zoom
                  </div>
                  <div className="inline-flex items-center gap-0.5 rounded-full bg-white/90 p-0.5 text-[10px] font-semibold text-neutral-600 shadow-sm backdrop-blur-md">
                    {(['auto', 'low', 'high'] as GraphicsMode[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGraphicsMode(g)}
                        className={`rounded-full px-2 py-1 capitalize transition ${
                          graphicsMode === g
                            ? 'bg-[#111315] text-white'
                            : 'hover:bg-neutral-100'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desktop Bottom-Right Minimal Color Legend */}
                <div className="absolute right-3.5 bottom-3.5 z-10 hidden items-center gap-3 rounded-full bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-neutral-700 shadow-sm backdrop-blur-md sm:flex">
                  {(['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map((b) => (
                    <span key={b} className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: BLOCK_META[b].swatch }}
                      />
                      {BLOCK_META[b].shortLabel}
                    </span>
                  ))}
                  {colorMode === 'status' && (
                    <span className="inline-flex items-center gap-1.5 border-l border-neutral-200 pl-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                      Sold
                    </span>
                  )}
                </div>
              </div>

              {/* Mobile: compact Legend + GPU cycler below map */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200/80 bg-white px-3 py-2 sm:hidden">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-neutral-700">
                  {(['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map((b) => (
                    <span key={b} className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full border border-black/15"
                        style={{ backgroundColor: BLOCK_META[b].swatch }}
                      />
                      {b === 'PREMIUM' ? 'Prem' : b.charAt(0)}
                    </span>
                  ))}
                  {colorMode === 'status' && (
                    <span className="inline-flex items-center gap-1 border-l border-neutral-200 pl-2">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      Sold
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setGraphicsMode((g) =>
                      g === 'auto' ? 'low' : g === 'low' ? 'high' : 'auto'
                    )
                  }
                  className="shrink-0 rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[10px] font-semibold text-neutral-600 capitalize"
                >
                  {graphicsMode} GPU
                </button>
              </div>
            </div>

            {/* Right Plot Inspector Panel */}
            <div id="plot-inspector" className="scroll-mt-4 max-h-[440px] lg:h-[600px] lg:max-h-none xl:h-[640px]">
              <PlotDetailPanel
                selectedPlot={selectedPlot}
                availablePlots={availableMatchingPlots}
                onSelectPlot={handleSelectPlot}
                showDreamHome={showDreamHome}
                onToggleDreamHome={() => setShowDreamHome((v) => !v)}
                onChangeStatus={handleUpdateStatus}
                onAddLead={handleAddLead}
                onSharePlot={(id) => handleShare(id)}
              />
            </div>
          </section>
        </main>
      </div>

      {/* ====================================================================
          PURE WHITE ARCHITECTURAL CONTENT FLOW
          (Perumnas-style split overview + 3 editorial stat counters)
         ==================================================================== */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <section
          id="overview"
          className="scroll-mt-24 grid gap-10 py-16 sm:py-24 lg:grid-cols-[0.95fr_1.05fr] lg:items-start"
        >
          <div>
            <h2 className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[#111315] sm:text-4xl lg:text-[42px]">
              Enjoy Quality Living at Growth Town Phase 2
            </h2>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setBrochureOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#111315] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
              >
                <FileText className="h-3.5 w-3.5" />
                Download Brochure
              </button>
            </div>
          </div>

          <div>
            <p className="max-w-xl text-sm leading-relaxed text-neutral-500 sm:text-[15px]">
              Thoughtfully laid out beside Padalam Junction and the NH-32 (GST Road) corridor, Growth Town – Phase 2 brings together wide black-top avenues, solar street lighting, landscaped parks, and full-perimeter security across a DTCP-approved (248/206) gated community ready for your custom villa.
            </p>

            {/* 3 Minimalist Editorial KPI Counters (single source of truth!) */}
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-neutral-200/80 pt-7">
              <div>
                <div className="font-display text-2xl font-bold tracking-tight tabular-nums text-[#111315] sm:text-4xl">
                  {counts.total}
                </div>
                <div className="mt-1 text-xs text-neutral-500">Total Plots</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tracking-tight tabular-nums text-[#111315] sm:text-4xl">
                  {counts.available}
                </div>
                <div className="mt-1 text-xs text-neutral-500">Available Now</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tracking-tight tabular-nums text-[#111315] sm:text-4xl">
                  6.32<span className="text-base font-semibold text-neutral-400 sm:text-xl"> Ac</span>
                </div>
                <div className="mt-1 text-xs text-neutral-500">Total Extent</div>
              </div>
            </div>
          </div>
        </section>

        {/* Amenities & Verification Seals */}
        <AmenitiesSection />

        {/* Padalam, Madurantakam, Chengalpattu & GST Road Corridor Guide */}
        <CorridorGuideSection />

        {/* Location Advantages (Padalam Junction) */}
        <LocationSection />

        {/* Frequently Asked Questions & Developer/Platform Disclosure */}
        <FaqAndDisclosure />
      </div>

      {/* Architectural Dark Obsidian Footer */}
      <footer className="bg-[#0d1014] text-white">
        <div className="mx-auto max-w-[1440px] px-4 pt-14 pb-10 sm:px-8 sm:pt-18 sm:pb-12">
          {/* Top Row: Brand Identity + Direct Phone CTA */}
          <div className="flex flex-col items-start justify-between gap-8 pb-12 sm:flex-row sm:items-end">
            <div className="max-w-sm">
              <div className="inline-flex items-center gap-3">
                <span className="flex h-10 items-center overflow-hidden rounded-lg bg-white px-2">
                  <img
                    src="/growth-town-logo.png"
                    alt="Growth Town – Phase 2"
                    width={58}
                    height={38}
                    className="h-7 w-auto object-contain"
                  />
                </span>
                <div>
                  <div className="font-display text-base font-bold tracking-tight text-white">
                    {PROJECT_INFO.brandName}{' '}
                    <span className="font-normal text-white/55">{PROJECT_INFO.phase}</span>
                  </div>
                  <div className="text-[11px] text-white/45">
                    Near Padalam Junction · NH-32
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-white/55">
                {PROJECT_INFO.tagline}. A DTCP-approved gated villa plot community along the GST Road corridor.
              </p>
            </div>

            <div className="sm:text-right">
              <div className="text-[10px] font-medium tracking-[0.16em] text-white/40 uppercase">
                Enquiries &amp; Site Visits
              </div>
              <a
                href={`tel:${PROJECT_INFO.phoneDisplay.replace(/\s+/g, '')}`}
                onClick={() => trackEvent('click_call', { button_location: 'footer' })}
                className="mt-1.5 inline-flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight tabular-nums text-white transition hover:text-[#9cb9d2] sm:text-3xl"
              >
                <Phone className="h-5 w-5 text-white/45" />
                {PROJECT_INFO.phoneDisplay}
              </a>
            </div>
          </div>

          {/* Middle 3-Column Hairline Directory */}
          <div className="grid grid-cols-1 gap-8 border-t border-white/10 py-10 text-xs sm:grid-cols-3">
            <div>
              <div className="text-[10px] font-medium tracking-[0.16em] text-white/40 uppercase">
                Site Address
              </div>
              <address className="mt-3 space-y-1 not-italic leading-relaxed text-white/75">
                <div>Padalam Junction, GST Road (NH-32)</div>
                <div>Madurantakam Taluk, Chengalpattu</div>
                <div>Tamil Nadu 603308</div>
              </address>
            </div>

            <div>
              <div className="text-[10px] font-medium tracking-[0.16em] text-white/40 uppercase">
                Explore
              </div>
              <nav aria-label="Footer navigation" className="mt-3 grid grid-cols-2 gap-y-2 text-white/75">
                <a href="#map-viewport" className="transition hover:text-white">Interactive Layout</a>
                <a href="#overview" className="transition hover:text-white">Overview</a>
                <a href="#amenities" className="transition hover:text-white">Amenities</a>
                <a href="#nearby" className="transition hover:text-white">Location</a>
                <a href="#corridor-guide" className="transition hover:text-white">Corridor Guide</a>
                <a href="#faq" className="transition hover:text-white">FAQ</a>
              </nav>
            </div>

            <div>
              <div className="text-[10px] font-medium tracking-[0.16em] text-white/40 uppercase">
                Project Summary
              </div>
              <ul className="mt-3 space-y-1.5 tabular-nums text-white/75">
                <li>{PROJECT_INFO.dtcpNumber}</li>
                <li>{PROJECT_INFO.reraStatus}</li>
                <li>6.32 Acres · 176 Plots · 157,519 sq.ft</li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal Hairline */}
          <div className="flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 pb-16 text-[11px] text-white/40 sm:flex-row sm:items-center sm:pb-0">
            <div>© 2026 Growth Town – Phase 2. All rights reserved.</div>
            <div>Indicative layout · verify original documents prior to registration.</div>
          </div>
        </div>
      </footer>

      {/* Mobile Peek Bar when a plot is selected (tapping jumps straight to details) */}
      {selectedPlot && (
        <button
          type="button"
          onClick={() =>
            document
              .getElementById('plot-inspector')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          className="fixed bottom-4 left-3 right-[76px] z-40 flex min-h-[50px] items-center justify-between gap-3 rounded-full bg-[#111315]/95 px-4 py-2 text-left text-white shadow-[0_14px_34px_-10px_rgba(17,19,21,0.45)] backdrop-blur-md active:scale-[0.99] lg:hidden"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: BLOCK_META[selectedPlot.block].swatch }}
            />
            <span className="truncate font-display text-sm font-bold tabular-nums">
              Plot #{selectedPlot.id}
            </span>
            <span className="text-xs font-medium tabular-nums text-white/65">
              {formatLakhs(selectedPlot.totalPrice)}
            </span>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[#9cb9d2]">
            Details ↓
          </span>
        </button>
      )}

      {/* Single Floating WhatsApp Button (Wikimedia Public Domain SVG) */}
      <a
        href={buildWhatsAppUrl(
          PROJECT_INFO.whatsappNumber,
          'Hi! I saw the 3D layout for Growth Town Phase 2 (Padalam Junction) and want plot details.'
        )}
        onClick={() => trackEvent('click_whatsapp', { button_location: 'floating_button' })}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed right-4 bottom-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_-8px_rgba(17,19,21,0.3)] ring-1 ring-black/6 transition hover:scale-105 sm:right-5 sm:bottom-5 sm:h-13 sm:w-13"
      >
        <WhatsAppIcon className="h-10 w-10 sm:h-11 sm:w-11" />
      </a>

      {/* Modals */}
      <BrochureModal
        open={brochureOpen}
        onClose={() => setBrochureOpen(false)}
        onAddLead={handleAddLead}
      />
      <PromoterPanelModal
        open={promoterOpen}
        onClose={() => setPromoterOpen(false)}
        plots={enrichedPlots}
        blockRates={blockRates}
        leads={leads}
        onUpdateRate={handleUpdateRate}
        onUpdateStatus={handleUpdateStatus}
        onResetDefaults={handleResetDefaults}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
