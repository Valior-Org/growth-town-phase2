import { useEffect } from 'react';
import { ArrowUpRight, FileText, Share2, SlidersHorizontal, X } from 'lucide-react';
import { PROJECT_INFO } from '../data/locationData';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  leadsCount: number;
  onOpenBrochure: () => void;
  onShare: () => void;
  onOpenPromoter: () => void;
}

const NAV_ITEMS = [
  { href: '#map-viewport', label: 'Interactive Layout', meta: '2D & 3D' },
  { href: '#overview', label: 'Overview', meta: '6.32 Acres' },
  { href: '#amenities', label: 'Amenities & Approvals', meta: 'DTCP 248/206' },
  { href: '#inventory', label: 'Plot Inventory', meta: '176 Plots' },
  { href: '#corridor-guide', label: 'Padalam & GST Road', meta: 'NH-32' },
  { href: '#nearby', label: 'Connectivity', meta: 'Directions' },
  { href: '#faq', label: 'FAQ & Disclosure', meta: 'Buyer Guide' },
];

export function MenuDrawer({
  open,
  onClose,
  leadsCount,
  onOpenBrochure,
  onShare,
  onOpenPromoter,
}: MenuDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation menu"
    >
      {/* Subtle scrim */}
      <div
        className="absolute inset-0 bg-[#111315]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Minimal architectural slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-xs flex-col justify-between bg-white px-6 py-6 shadow-2xl">
        <div>
          <div className="flex items-center justify-between border-b border-neutral-100 pb-5">
            <div className="flex items-center gap-2.5">
              <img
                src="/growth-town-logo.png"
                alt="Growth Town – Phase 2"
                width={52}
                height={34}
                className="h-8 w-auto object-contain"
              />
              <div>
                <div className="font-display text-sm font-bold tracking-tight text-[#111315]">
                  {PROJECT_INFO.brandName}
                </div>
                <div className="text-[10px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                  {PROJECT_INFO.phase} · Padalam
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100 hover:text-[#111315]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Primary navigation" className="mt-5 divide-y divide-neutral-100">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={onClose}
                className="group flex items-center justify-between py-3.5 text-sm font-medium text-[#111315] transition hover:text-[#4c779e]"
              >
                <span>{item.label}</span>
                <span className="flex items-center gap-1.5 text-[11px] text-neutral-400 group-hover:text-[#4c779e]">
                  <span>{item.meta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>
            ))}
          </nav>
        </div>

        {/* Single consolidated utility area (zero header duplication) */}
        <div className="space-y-2 border-t border-neutral-100 pt-5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBrochure();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
          >
            <FileText className="h-3.5 w-3.5" />
            Download Brochure (PDF)
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onShare();
              }}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#f3f4f6] px-3 py-2 text-xs font-medium text-[#111315] transition hover:bg-neutral-200"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPromoter();
              }}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#f3f4f6] px-3 py-2 text-xs font-medium text-[#111315] transition hover:bg-neutral-200"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Promoter</span>
              {leadsCount > 0 && (
                <span className="rounded-full bg-[#111315] px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {leadsCount}
                </span>
              )}
            </button>
          </div>

          <p className="pt-2 text-center text-[11px] text-neutral-400">
            {PROJECT_INFO.phoneDisplay} · GST Road (NH-32)
          </p>
        </div>
      </aside>
    </div>
  );
}
