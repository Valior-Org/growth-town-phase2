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
  const cls = 'h-5 w-5 text-emerald-700';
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
    <section className="border-t border-slate-200/80 pt-10">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Layout amenities & approvals
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Every feature from the Growth Town – Phase 2 brochure built into the
            3D master plan.
          </p>
        </div>

        {/* Gold Seals matching brochure */}
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-amber-100/60 px-4 py-2.5 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-yellow-700 text-white shadow-inner">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                DTCP Approved
              </div>
              <div className="font-display text-sm font-extrabold text-slate-900">
                248/206
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-amber-100/60 px-4 py-2.5 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-yellow-700 text-white shadow-inner">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                Verified Layout
              </div>
              <div className="font-display text-sm font-extrabold text-slate-900">
                {PROJECT_INFO.reraStatus}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AMENITIES.map((a) => (
          <div
            key={a.id}
            className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-emerald-200"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
              <AmenityIcon icon={a.icon} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {a.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
