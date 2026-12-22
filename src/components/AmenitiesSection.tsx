import {
  Award,
  BrickWall,
  Droplets,
  Flower2,
  Route,
  ShieldCheck,
  Sun,
  Trees,
} from 'lucide-react';
import { AMENITIES, PROJECT_INFO } from '../data/locationData';

function AmenityIcon({ icon }: { icon: string }) {
  const cls = 'h-4 w-4 text-[#145a3e]';
  switch (icon) {
    case 'road':
      return <Route className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'sun':
      return <Sun className={cls} />;
    case 'trees':
      return <Trees className={cls} />;
    case 'flower':
      return <Flower2 className={cls} />;
    case 'wall':
      return <BrickWall className={cls} />;
    case 'droplets':
      return <Droplets className={cls} />;
    default:
      return <Award className={cls} />;
  }
}

export function AmenitiesSection() {
  return (
    <section className="border-t border-stone-200/80 pt-10">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
            Master Plan Infrastructure
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl">
            Layout amenities & approvals
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Every specification from the Growth Town – Phase 2 brochure modeled into the 3D layout.
          </p>
        </div>

        {/* Heritage Verification Seals */}
        <div className="flex flex-wrap gap-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-[#d6c297] bg-[#fbf8f0] px-3.5 py-2 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#a07834]/15 text-[#8a6423]">
              <Award className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-[#8a6423] uppercase">
                DTCP Approved
              </div>
              <div className="font-display text-sm font-extrabold tabular-nums text-[#131e19]">
                248/206
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#d6c297] bg-[#fbf8f0] px-3.5 py-2 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#a07834]/15 text-[#8a6423]">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-[#8a6423] uppercase">
                Verified Layout
              </div>
              <div className="font-display text-sm font-extrabold text-[#131e19]">
                {PROJECT_INFO.reraStatus}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Architectural Hairline Grid */}
      <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-200/80 shadow-[0_1px_3px_rgba(20,33,28,0.04)] sm:grid-cols-2 lg:grid-cols-4">
        {AMENITIES.map((a, idx) => (
          <div
            key={a.id}
            className="flex flex-col justify-between bg-white p-4.5 transition hover:bg-[#faf9f6]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f0f6f3]">
                <AmenityIcon icon={a.icon} />
              </div>
              <span className="font-display text-[11px] font-bold tabular-nums text-stone-300">
                0{idx + 1}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-bold text-[#131e19]">{a.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                {a.detail}
              </p>
            </div>
          </div>
        ))}
        {/* Clean 8th cell completing the 4x2 grid without awkward orphan space on lg */}
        <div className="hidden flex-col justify-between bg-[#f8f6f1] p-4.5 lg:flex">
          <div className="text-[10px] font-bold tracking-[0.12em] text-[#8a6423] uppercase">
            Padalam Junction
          </div>
          <div>
            <div className="font-display text-sm font-extrabold text-[#131e19]">
              Ready for Registration
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Clear parent documents, patta & immediate villa construction support.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
