import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  FileImage,
  Filter,
  Layers,
  MapPin,
  MessageCircle,
  Phone,
  RotateCw,
  Search,
  Share2,
  SlidersHorizontal,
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
import { PlotInventoryTable } from './components/PlotInventoryTable';
import { CorridorGuideSection } from './components/CorridorGuideSection';
import { LocationSection } from './components/LocationSection';
import { FaqAndDisclosure } from './components/FaqAndDisclosure';
import { SeoHead } from './components/SeoHead';
import { StructuredData } from './components/StructuredData';
import { BrochureModal } from './components/BrochureModal';
import { PromoterPanelModal } from './components/PromoterPanelModal';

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

  // Filters
  const [activeStatuses, setActiveStatuses] = useState<Set<PlotStatus>>(
    () => new Set(['available', 'booked', 'sold'])
  );
  const [selectedBlock, setSelectedBlock] = useState<PlotBlock | 'ALL'>('ALL');
  const [selectedFacing, setSelectedFacing] = useState<PlotFacing | 'ALL'>('ALL');
  const [mainRoadOnly, setMainRoadOnly] = useState(false);
  const [cornerOnly, setCornerOnly] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Enriched plots combining base geometry + live status + live rate/price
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
    if (selectedPlotId !== null) url.searchParams.set('plot', String(selectedPlotId));
    else url.searchParams.delete('plot');
    window.history.replaceState({}, '', url.toString());
  }, [selectedPlotId]);

  // Persist promoter state
  useEffect(() => {
    localStorage.setItem(STORAGE_STATUS_KEY, JSON.stringify(statusOverrides));
  }, [statusOverrides]);
  useEffect(() => {
    localStorage.setItem(STORAGE_RATES_KEY, JSON.stringify(blockRates));
  }, [blockRates]);
  useEffect(() => {
    localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(leads));
  }, [leads]);

  // Reset Dream Home preview when switching away from plot
  useEffect(() => {
    if (selectedPlotId === null) setShowDreamHome(false);
  }, [selectedPlotId]);

  // Status counts (overall layout)
  const counts = useMemo(() => {
    let available = 0;
    let booked = 0;
    let sold = 0;
    for (const p of enrichedPlots) {
      if (p.status === 'available') available++;
      else if (p.status === 'booked') booked++;
      else sold++;
    }
    return { total: enrichedPlots.length, available, booked, sold };
  }, [enrichedPlots]);

  // Filtered plot IDs
  const matchedIds = useMemo(() => {
    const q = searchText.trim().replace('#', '');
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

  const availableMatchingPlots = useMemo(
    () => enrichedPlots.filter((p) => p.status === 'available' && matchedIds.has(p.id)),
    [enrichedPlots, matchedIds]
  );

  const selectedPlot = useMemo(
    () => enrichedPlots.find((p) => p.id === selectedPlotId) ?? null,
    [enrichedPlots, selectedPlotId]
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
      return next;
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = Number(searchText.trim().replace('#', ''));
    if (Number.isInteger(cleaned) && PLOTS.some((p) => p.id === cleaned)) {
      trackEvent('search_plot', {
        plot_number: cleaned,
        search_found: true,
        button_location: 'header_search',
      });
      handleSelectPlot(cleaned);
    } else {
      trackEvent('search_plot', {
        search_found: false,
        button_location: 'header_search',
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
    if (mode !== 'aerial' || selectedPlotId === null) {
      if (mode === 'entrance' || mode === 'top') setShowDreamHome(false);
    }
  };

  const scrollToNearby = () => {
    const el = document.getElementById('nearby');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const activeFilterCount =
    (activeStatuses.size < 3 ? 1 : 0) +
    (selectedBlock !== 'ALL' ? 1 : 0) +
    (selectedFacing !== 'ALL' ? 1 : 0) +
    (mainRoadOnly ? 1 : 0) +
    (cornerOnly ? 1 : 0) +
    (budgetCap < maxPlotPrice ? 1 : 0) +
    (searchText.trim().length > 0 ? 1 : 0);

  const onlyAvailableActive =
    activeStatuses.size === 1 && activeStatuses.has('available');

  const toggleAvailableQuick = () => {
    if (onlyAvailableActive) {
      setActiveStatuses(new Set(['available', 'booked', 'sold']));
      trackEvent('apply_plot_filter', { filter_type: 'availability', filter_value: 'all', button_location: 'quick_toggle' });
    } else {
      setActiveStatuses(new Set(['available']));
      trackEvent('apply_plot_filter', { filter_type: 'availability', filter_value: 'available', button_location: 'quick_toggle' });
    }
  };

  const resetFilters = () => {
    setActiveStatuses(new Set(['available', 'booked', 'sold']));
    setSelectedBlock('ALL');
    setSelectedFacing('ALL');
    setMainRoadOnly(false);
    setCornerOnly(false);
    setBudgetCap(maxPlotPrice);
    setSearchText('');
  };

  return (
    <div className="min-h-screen bg-[#f4f2ec] text-[#131e19]">
      <SeoHead
        title="Growth Town | Residential Plots for Sale in Padalam"
        description="Explore Growth Town residential plots near Padalam Junction, Chengalpattu. View current prices, available plots, interactive 3D layouts and book a site visit."
        path="/"
        modifiedTime="2026-12-23"
      />
      <StructuredData plots={enrichedPlots} />
      {/* Architectural Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
          {/* Brand */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-[#faf9f6] sm:h-10 sm:w-10">
              <svg viewBox="0 0 40 40" className="h-6 w-6 sm:h-7 sm:w-7" fill="none">
                <path
                  d="M8 22L20 10L32 22"
                  stroke="#3d4957"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 30H29"
                  stroke="#145a3e"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle cx="20" cy="23" r="2.8" fill="#145a3e" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <a
                  href="#map-viewport"
                  className="truncate font-display text-base font-extrabold tracking-tight text-[#131e19] sm:text-lg"
                >
                  {PROJECT_INFO.brandName}{' '}
                  <span className="text-[#145a3e]">{PROJECT_INFO.phase}</span>
                </a>
                <span className="hidden rounded border border-[#d6c297] bg-[#fbf8f0] px-1.5 py-0.5 text-[10px] font-bold text-[#8a6423] lg:inline-flex">
                  DTCP 248/206
                </span>
                <span className="hidden rounded border border-stone-200 bg-[#faf9f6] px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 xl:inline-flex">
                  {PROJECT_INFO.reraStatus}
                </span>
              </div>
              <p className="truncate text-[11px] text-stone-500 sm:text-xs">
                {PROJECT_INFO.locationShort} · GST Road (NH-32)
              </p>
            </div>
          </div>

          {/* Right: Unified Inventory Capsule + Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Compact Inventory Capsule on Mobile */}
            <div className="flex items-center divide-x divide-stone-200 rounded-xl border border-stone-200/90 bg-[#faf9f6] text-[11px] tabular-nums md:hidden">
              <span className="px-2 py-1 font-bold text-[#145a3e]">
                {counts.available} Open
              </span>
              <span className="px-2 py-1 font-semibold text-stone-500">
                {counts.sold} Sold
              </span>
            </div>

            {/* Full Unified Inventory Ledger on Desktop */}
            <div className="hidden items-center divide-x divide-stone-200 rounded-xl border border-stone-200/90 bg-[#faf9f6] text-xs tabular-nums md:flex">
              <div className="px-3 py-1.5">
                <strong className="font-display font-extrabold text-[#131e19]">
                  {counts.total}
                </strong>{' '}
                <span className="text-stone-500">Total</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <strong className="font-display font-extrabold text-[#145a3e]">
                  {counts.available}
                </strong>
                <span className="text-stone-600">Available</span>
              </div>
              {counts.booked > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <strong className="font-display font-extrabold text-amber-900">
                    {counts.booked}
                  </strong>
                  <span className="text-stone-600">Booked</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                <strong className="font-display font-extrabold text-stone-700">
                  {counts.sold}
                </strong>
                <span className="text-stone-500">Sold</span>
              </div>
            </div>

            {/* Header Buttons */}
            <button
              type="button"
              onClick={() => setBrochureOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#131e19] transition hover:bg-stone-50"
              title="Download Growth Town Phase 2 PDF brochure"
            >
              <FileImage className="h-3.5 w-3.5 text-[#145a3e]" />
              <span className="hidden sm:inline">Brochure</span>
            </button>
            <button
              type="button"
              onClick={() => handleShare()}
              className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#131e19] transition hover:bg-stone-50 sm:inline-flex"
              title="Copy shareable link"
            >
              <Share2 className="h-3.5 w-3.5 text-stone-600" />
              <span className="hidden lg:inline">Share</span>
            </button>
            <button
              type="button"
              onClick={() => setPromoterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#131e19] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 sm:px-3"
              title="Open Promoter Controls"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Promoter</span>
              {leads.length > 0 && (
                <span className="rounded-full bg-[#145a3e] px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {leads.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-3 py-3 sm:px-6 sm:py-4">
        {/* Crisp single H1 aligned with prerendered HTML & search intent */}
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="font-display text-base font-extrabold tracking-tight text-[#131e19] sm:text-xl">
            Residential Plots for Sale in Padalam – Growth Town
          </h1>
          <p className="text-[11px] text-stone-500 sm:text-xs">
            6.32 Acres · 176 Plots (157,519 sq.ft) · DTCP 248/206 · Madurantakam Taluk, Chengalpattu
          </p>
        </div>

        {/* Mobile Compact Quick Filter Row (keeps 3D map right near the fold!) */}
        <div className="mb-2.5 flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleAvailableQuick}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              onlyAvailableActive
                ? 'border-[#145a3e] bg-[#145a3e] text-white'
                : 'border-stone-200 bg-white text-[#131e19]'
            }`}
          >
            {onlyAvailableActive ? 'Available Only' : 'All Plots'}
          </button>

          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              inputMode="numeric"
              placeholder="Jump to plot # (1–176)"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#131e19] outline-none focus:border-[#145a3e]"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              mobileFiltersOpen || activeFilterCount > 0
                ? 'border-[#131e19] bg-[#131e19] text-white'
                : 'border-stone-200 bg-white text-[#131e19]'
            }`}
          >
            {mobileFiltersOpen ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Filter className="h-3.5 w-3.5" />
            )}
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#145a3e] px-1.5 text-[10px] font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Filter Ribbon (Always visible on md+, collapsible on mobile) */}
        <section
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden'
          } mb-3 flex-wrap items-center gap-2 rounded-2xl border border-stone-200/90 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(20,33,28,0.04)] md:mb-4 md:flex`}
        >
          {/* Status filter pills */}
          <div className="flex items-center gap-1">
            {(['available', 'booked', 'sold'] as PlotStatus[]).map((st) => {
              const active = activeStatuses.has(st);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStatusFilter(st)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? STATUS_META[st].activeClass
                      : 'border-stone-200 bg-[#faf9f6] text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white/90' : STATUS_META[st].dotClass}`}
                  />
                  {STATUS_META[st].label}
                </button>
              );
            })}
          </div>

          <div className="hidden h-5 w-px bg-stone-200 lg:block" />

          {/* Block filter */}
          <select
            aria-label="Filter by block"
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value as PlotBlock | 'ALL')}
            className="rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1 text-xs font-semibold text-[#131e19] outline-none hover:bg-stone-100 focus:border-[#145a3e]"
          >
            <option value="ALL">All blocks</option>
            <option value="PREMIUM">Premium Plots</option>
            <option value="A-BLOCK">A-Block</option>
            <option value="B-BLOCK">B-Block</option>
            <option value="C-BLOCK">C-Block</option>
          </select>

          {/* Facing filter */}
          <select
            aria-label="Filter by facing"
            value={selectedFacing}
            onChange={(e) => setSelectedFacing(e.target.value as PlotFacing | 'ALL')}
            className="rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1 text-xs font-semibold text-[#131e19] outline-none hover:bg-stone-100 focus:border-[#145a3e]"
          >
            <option value="ALL">All facings</option>
            <option value="North">North facing</option>
            <option value="South">South facing</option>
            <option value="East">East facing</option>
            <option value="West">West facing</option>
          </select>

          {/* Road & Corner toggles */}
          <button
            type="button"
            onClick={() => setMainRoadOnly((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              mainRoadOnly
                ? 'border-[#131e19] bg-[#131e19] text-white'
                : 'border-stone-200 bg-[#faf9f6] text-stone-700 hover:bg-stone-100'
            }`}
          >
            Main road
          </button>
          <button
            type="button"
            onClick={() => setCornerOnly((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              cornerOnly
                ? 'border-[#131e19] bg-[#131e19] text-white'
                : 'border-stone-200 bg-[#faf9f6] text-stone-700 hover:bg-stone-100'
            }`}
          >
            Corner plots
          </button>

          {/* Budget Slider */}
          <label className="flex items-center gap-2 rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1 text-xs text-stone-700">
            <span className="whitespace-nowrap font-medium tabular-nums">
              Up to <strong className="text-[#145a3e]">{formatLakhs(budgetCap)}</strong>
            </span>
            <input
              type="range"
              min={1000000}
              max={maxPlotPrice}
              step={50000}
              value={budgetCap}
              onChange={(e) => setBudgetCap(Number(e.target.value))}
              className="w-20 accent-[#145a3e] sm:w-28"
            />
          </label>

          {/* Desktop Plot # search */}
          <form onSubmit={handleSearchSubmit} className="relative ml-auto hidden items-center md:flex">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              inputMode="numeric"
              placeholder="Plot # (1–176)"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-32 rounded-lg border border-stone-200 bg-[#faf9f6] py-1 pr-3 pl-8 text-xs font-medium text-[#131e19] outline-none focus:w-40 focus:border-[#145a3e] focus:bg-white"
            />
          </form>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-stone-600 underline decoration-stone-300 underline-offset-2 hover:text-[#131e19]"
            >
              Reset
            </button>
          )}
        </section>

        {/* Main 3D Layout + Sticky Detail Panel */}
        <section className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_390px]">
          {/* Mobile: single-line horizontally scrollable view strip ABOVE map */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:hidden">
            <button
              type="button"
              onClick={() => {
                const next = mapEngine === '3d' ? '2d' : '3d';
                setMapEngine(next);
                trackEvent(next === '3d' ? 'switch_3d_view' : 'switch_2d_view', {
                  button_location: 'mobile_toolbar',
                });
              }}
              className="shrink-0 rounded-xl border border-[#145a3e] bg-[#f0f6f3] px-3 py-1.5 text-xs font-bold text-[#145a3e]"
            >
              {mapEngine === '3d' ? '2D Plan' : '3D View'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMapEngine('3d');
                triggerView('aerial');
              }}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                mapEngine === '3d' && viewMode === 'aerial'
                  ? 'border-[#131e19] bg-[#131e19] text-white'
                  : 'border-stone-200 bg-white text-stone-700'
              }`}
            >
              3D aerial
            </button>
            <button
              type="button"
              onClick={() => triggerView('top')}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'top'
                  ? 'border-[#131e19] bg-[#131e19] text-white'
                  : 'border-stone-200 bg-white text-stone-700'
              }`}
            >
              Top view
            </button>
            <button
              type="button"
              onClick={() => triggerView('entrance')}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'entrance'
                  ? 'border-[#131e19] bg-[#131e19] text-white'
                  : 'border-stone-200 bg-white text-stone-700'
              }`}
            >
              Entrance
            </button>
            <button
              type="button"
              onClick={() => setColorMode((m) => (m === 'status' ? 'block' : 'status'))}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
            >
              <Layers className="h-3.5 w-3.5 text-[#145a3e]" />
              {colorMode === 'status' ? 'By Status' : 'By Block'}
            </button>
            <button
              type="button"
              onClick={() => setLightingMode((m) => (m === 'day' ? 'evening' : 'day'))}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                lightingMode === 'evening'
                  ? 'border-indigo-950 bg-indigo-950 text-amber-200'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              {lightingMode === 'day' ? <Sun className="h-3.5 w-3.5" /> : <Sunset className="h-3.5 w-3.5" />}
              {lightingMode === 'day' ? 'Day' : 'Evening'}
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                autoRotate
                  ? 'border-[#145a3e] bg-[#145a3e] text-white'
                  : 'border-stone-200 bg-white text-stone-700'
              }`}
            >
              <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
              Spin
            </button>
            <button
              type="button"
              onClick={scrollToNearby}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
            >
              <MapPin className="h-3.5 w-3.5 text-[#145a3e]" />
              Nearby
            </button>
          </div>

          {/* 2D / 3D Canvas Wrapper */}
          <div id="map-viewport" className="scroll-mt-20 flex flex-col gap-2">
            <div className="relative h-[62vh] min-h-[420px] rounded-2xl ring-1 ring-stone-900/8 shadow-[0_8px_30px_-8px_rgba(20,33,28,0.12)] sm:h-[65vh] lg:h-[calc(100vh-188px)] lg:min-h-[540px]">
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

              {/* Desktop Floating Camera & Lighting Pill Toolbar (top-left) */}
              <div className="pointer-events-auto absolute top-3 left-3 z-10 hidden max-w-[calc(100%-96px)] flex-wrap items-center gap-1 rounded-2xl border border-stone-200/70 bg-white/90 p-1.5 shadow-[0_4px_20px_-4px_rgba(20,33,28,0.14)] backdrop-blur-md sm:flex">
                <button
                  type="button"
                  onClick={() => {
                    setMapEngine('2d');
                    trackEvent('switch_2d_view', { button_location: 'desktop_toolbar' });
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    mapEngine === '2d'
                      ? 'bg-[#145a3e] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  2D plan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapEngine('3d');
                    triggerView('aerial');
                    trackEvent('switch_3d_view', { button_location: 'desktop_toolbar' });
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    mapEngine === '3d' && viewMode === 'aerial'
                      ? 'bg-[#131e19] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  3D aerial
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapEngine('3d');
                    triggerView('top');
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    mapEngine === '3d' && viewMode === 'top'
                      ? 'bg-[#131e19] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Top view
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapEngine('3d');
                    triggerView('entrance');
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    mapEngine === '3d' && viewMode === 'entrance'
                      ? 'bg-[#131e19] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Entrance view
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    autoRotate
                      ? 'bg-[#145a3e] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
                  Auto rotate
                </button>
                <button
                  type="button"
                  onClick={scrollToNearby}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#145a3e]" />
                  Nearby
                </button>

                <div className="mx-0.5 h-5 w-px bg-stone-200" />

                <button
                  type="button"
                  onClick={() => setLightingMode('day')}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    lightingMode === 'day'
                      ? 'bg-amber-100/90 text-amber-950'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Day
                </button>
                <button
                  type="button"
                  onClick={() => setLightingMode('evening')}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    lightingMode === 'evening'
                      ? 'bg-indigo-950 text-amber-200'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Sunset className="h-3.5 w-3.5" />
                  Evening
                </button>
              </div>

              {/* Top-Right Compass Rose (compact on mobile) + Desktop Color Mode Toggle */}
              <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => triggerView('top')}
                  title="North up (Top view)"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/70 bg-white/92 shadow-md backdrop-blur-md transition hover:scale-105 sm:h-11 sm:w-11"
                >
                  <div
                    className="relative flex h-7 w-7 items-center justify-center transition-transform duration-150 sm:h-8 sm:w-8"
                    style={{ transform: `rotate(${-compassYaw}deg)` }}
                  >
                    <Compass className="h-6 w-6 text-stone-400 sm:h-7 sm:w-7" strokeWidth={1.5} />
                    <span className="absolute -top-0.5 text-[8px] font-black text-rose-600 sm:text-[9px]">
                      N
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setColorMode((m) => (m === 'status' ? 'block' : 'status'))
                  }
                  className="hidden items-center gap-1.5 rounded-xl border border-stone-200/70 bg-white/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#131e19] shadow-md backdrop-blur-md transition hover:bg-white sm:inline-flex"
                  title="Switch between availability view and full block colors"
                >
                  <Layers className="h-3.5 w-3.5 text-[#145a3e]" />
                  {colorMode === 'status' ? 'By Status' : 'By Block'}
                </button>
              </div>

              {/* Desktop Bottom-Left Controls Hint & Graphics Quality */}
              <div className="pointer-events-auto absolute bottom-3 left-3 z-10 hidden flex-wrap items-center gap-2 sm:flex">
                <div className="rounded-xl border border-white/25 bg-[#131e19]/80 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                  Drag: rotate · Right-drag / WASD / Arrows: move · Scroll / pinch: zoom
                </div>
                <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200/70 bg-white/90 px-2 py-1 text-[11px] font-semibold text-stone-700 shadow-sm backdrop-blur-md">
                  <span className="text-stone-400">Graphics:</span>
                  {(['auto', 'low', 'high'] as GraphicsMode[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGraphicsMode(g)}
                      className={`rounded-md px-1.5 py-0.5 capitalize transition ${
                        graphicsMode === g
                          ? 'bg-[#131e19] text-white'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Desktop Bottom-Right Live Legend */}
              <div className="absolute right-3 bottom-3 z-10 hidden items-center gap-3 rounded-xl border border-stone-200/70 bg-white/92 px-3 py-1.5 text-[11px] font-semibold text-stone-700 shadow-sm backdrop-blur-md sm:flex">
                {colorMode === 'status' ? (
                  <>
                    {(['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map(
                      (b) => (
                        <span key={b} className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-sm border border-black/20"
                            style={{ backgroundColor: BLOCK_META[b].swatch }}
                          />
                          {BLOCK_META[b].shortLabel}
                        </span>
                      )
                    )}
                    {counts.booked > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        Booked
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 border-l border-stone-200 pl-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
                      Sold
                    </span>
                  </>
                ) : (
                  (['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map(
                    (b) => (
                      <span key={b} className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-sm border border-black/20"
                          style={{ backgroundColor: BLOCK_META[b].swatch }}
                        />
                        {BLOCK_META[b].shortLabel}
                      </span>
                    )
                  )
                )}
                <span className="border-l border-stone-200 pl-2 tabular-nums text-stone-500">
                  {matchedIds.size} shown
                </span>
              </div>
            </div>

            {/* Mobile: clean Legend + Graphics Cycler + Gesture Tip BELOW the map */}
            <div className="flex flex-col gap-1 rounded-xl border border-stone-200/80 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(20,33,28,0.04)] sm:hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-stone-700">
                  {(['PREMIUM', 'A-BLOCK', 'B-BLOCK', 'C-BLOCK'] as PlotBlock[]).map(
                    (b) => (
                      <span key={b} className="inline-flex items-center gap-1">
                        <span
                          className="h-2.5 w-2.5 rounded-sm border border-black/20"
                          style={{ backgroundColor: BLOCK_META[b].swatch }}
                        />
                        {b === 'PREMIUM' ? 'Prem' : b.charAt(0)}
                      </span>
                    )
                  )}
                  {colorMode === 'status' && counts.booked > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      Booked
                    </span>
                  )}
                  {colorMode === 'status' && (
                    <span className="inline-flex items-center gap-1 border-l border-stone-200 pl-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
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
                  className="shrink-0 rounded-lg border border-stone-200 bg-[#faf9f6] px-2 py-0.5 text-[10px] font-semibold text-stone-600 capitalize"
                  title="Tap to cycle graphics quality"
                >
                  {graphicsMode} GPU
                </button>
              </div>
              <div className="text-[10px] text-stone-400">
                1 finger: rotate or move · 2 fingers: pan & pinch zoom · Tap plot for details
              </div>
            </div>
          </div>

          {/* Sticky Right Plot Detail Panel */}
          <div className="lg:h-[calc(100vh-188px)] lg:min-h-[540px]">
            <PlotDetailPanel
              selectedPlot={selectedPlot}
              availablePlots={availableMatchingPlots}
              onSelectPlot={handleSelectPlot}
              showDreamHome={showDreamHome}
              onToggleDreamHome={() => setShowDreamHome((v) => !v)}
              onChangeStatus={handleUpdateStatus}
              onAddLead={handleAddLead}
              onSharePlot={(id) => handleShare(id)}
              onOpenBrochure={() => setBrochureOpen(true)}
            />
          </div>
        </section>

        {/* Amenities & Brochure Seals */}
        <div className="mt-10">
          <AmenitiesSection />
        </div>

        {/* Full Crawlable HTML Plot Inventory & Comparison Tool */}
        <PlotInventoryTable
          plots={enrichedPlots}
          matchedIds={matchedIds}
          selectedPlotId={selectedPlotId}
          onLocatePlot={handleSelectPlot}
        />

        {/* Padalam, Madurantakam, Chengalpattu & GST Road Corridor Guide */}
        <CorridorGuideSection onOpenBrochure={() => setBrochureOpen(true)} />

        {/* Location Advantages (Padalam Junction) */}
        <LocationSection />

        {/* Frequently Asked Questions & Developer/Platform Disclosure */}
        <FaqAndDisclosure />
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-stone-600 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="font-display text-sm font-extrabold text-[#131e19]">
              {PROJECT_INFO.brandName} · {PROJECT_INFO.phase}
            </div>
            <div className="mt-0.5">{PROJECT_INFO.locationFull}</div>
            <div className="mt-0.5 text-stone-400">
              {PROJECT_INFO.dtcpNumber} · {PROJECT_INFO.reraStatus} · {PROJECT_INFO.tagline}
            </div>
            <nav aria-label="Footer navigation" className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-[#145a3e]">
              <a href="#map-viewport" className="hover:underline">Interactive Map</a>
              <a href="#inventory" className="hover:underline">Available Plots</a>
              <a href="#amenities" className="hover:underline">Amenities</a>
              <a href="#corridor-guide" className="hover:underline">Corridor Guide</a>
              <a href="#nearby" className="hover:underline">Nearby Places</a>
              <a href="#faq" className="hover:underline">FAQ</a>
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBrochureOpen(true)}
              className="rounded-xl border border-stone-200 bg-[#faf9f6] px-3.5 py-2 font-semibold text-[#131e19] hover:bg-stone-100"
            >
              Download Brochure
            </button>
            <a
              href={`tel:${PROJECT_INFO.phoneDisplay.replace(/\s+/g, '')}`}
              onClick={() => trackEvent('click_call', { placement: 'footer' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 font-semibold text-[#131e19] hover:bg-stone-50"
            >
              <Phone className="h-4 w-4 text-[#145a3e]" />
              Call
            </a>
            <a
              href={buildWhatsAppUrl(
                PROJECT_INFO.whatsappNumber,
                'Hi! I would like to book a site visit for Growth Town Phase 2 near Padalam Junction.'
              )}
              onClick={() => trackEvent('click_whatsapp', { placement: 'footer' })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#145a3e] px-4 py-2 font-bold text-white shadow-sm hover:bg-[#0f4831]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp {PROJECT_INFO.phoneDisplay}
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (compact on mobile so it stays unobtrusive) */}
      <a
        href={buildWhatsAppUrl(
          PROJECT_INFO.whatsappNumber,
          'Hi! I saw the 3D layout for Growth Town Phase 2 (Padalam Junction) and want plot details.'
        )}
        onClick={() => trackEvent('click_whatsapp', { button_location: 'floating_button' })}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed right-4 bottom-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#145a3e] text-white shadow-lg ring-4 ring-[#145a3e]/15 transition hover:scale-105 hover:bg-[#0f4831] sm:right-5 sm:bottom-5 sm:h-13 sm:w-13"
      >
        <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6" />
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
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#131e19] px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
