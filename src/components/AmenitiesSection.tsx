import { AMENITIES, PROJECT_INFO } from '../data/locationData';

/**
 * Architectural specification ledger for community amenities & approvals.
 * Open hairline columns — zero icon-in-circle badges or SaaS card grids.
 */
export function AmenitiesSection() {
  return (
    <section
      id="amenities"
      className="scroll-mt-24 border-t border-neutral-200 py-16 sm:py-24"
    >
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#111315] sm:text-[40px]">
            Infrastructure &amp; amenities
          </h2>
          <p className="mt-2 max-w-lg text-sm text-neutral-500">
            Community specifications built directly into the Phase 2 master layout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-l-2 border-[#111315] pl-4 text-xs">
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
              DTCP Approval
            </span>
            <span className="font-display font-bold tabular-nums text-[#111315]">
              248/206
            </span>
          </div>
          <div className="h-6 w-px bg-neutral-200" />
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
              Registration
            </span>
            <span className="font-display font-bold text-[#111315]">
              {PROJECT_INFO.reraStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Open horizontal-ruled specification columns */}
      <div className="mt-12 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
        {AMENITIES.map((a) => (
          <div
            key={a.id}
            className="border-t border-neutral-200 py-6"
          >
            <h3 className="text-sm font-semibold text-[#111315]">
              {a.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
              {a.detail}
            </p>
          </div>
        ))}
        <div className="hidden border-t border-neutral-200 py-6 lg:block">
          <h3 className="text-sm font-semibold text-[#111315]">
            Ready for Registration
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
            Clear parent documents, patta &amp; immediate villa construction support.
          </p>
        </div>
      </div>
    </section>
  );
}
