import {
  Bus,
  ExternalLink,
  GraduationCap,
  Hospital,
  Plane,
  Route,
  School,
  TrainFront,
} from 'lucide-react';
import { LOCATION_CATEGORIES } from '../data/locationData';
import type { LocationCategory } from '../types';
import { trackEvent } from '../utils/analytics';

function CategoryIcon({ icon }: { icon: LocationCategory['icon'] }) {
  const cls = 'h-4 w-4 text-[#145a3e]';
  switch (icon) {
    case 'highway':
      return <Route className={cls} />;
    case 'hospital':
      return <Hospital className={cls} />;
    case 'school':
      return <School className={cls} />;
    case 'college':
      return <GraduationCap className={cls} />;
    case 'rail':
      return <TrainFront className={cls} />;
    case 'bus':
      return <Bus className={cls} />;
    case 'airport':
      return <Plane className={cls} />;
  }
}

export function LocationSection() {
  return (
    <section id="nearby" className="scroll-mt-20 py-10">
      <div className="mb-6">
        <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
          Connectivity · Padalam Junction (NH-32)
        </div>
        <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl">
          Location advantages
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Direct highway connectivity with schools, hospitals, colleges, and rail access nearby.
        </p>
      </div>

      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {LOCATION_CATEGORIES.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-stone-200/90 bg-white p-4.5 shadow-[0_1px_2px_rgba(20,33,28,0.04)]"
          >
            <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0f6f3]">
                <CategoryIcon icon={cat.icon} />
              </div>
              <h3 className="font-display text-sm font-bold tracking-tight text-[#131e19]">
                {cat.title}
              </h3>
            </div>
            <ul className="mt-3 divide-y divide-stone-100">
              {cat.items.map((item) => (
                <li
                  key={item.name}
                  className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-snug text-[#131e19]">
                      {item.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums text-stone-500">
                      <span className="font-semibold text-stone-700">
                        {item.distance}
                      </span>
                      <span>·</span>
                      <span>{item.duration}</span>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`}
                    onClick={() =>
                      trackEvent('get_directions', {
                        landmark_name: item.name,
                        category: cat.id,
                        button_location: 'location_section',
                      })
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-[#faf9f6] px-2.5 py-1 text-[11px] font-semibold text-[#145a3e] transition hover:border-[#145a3e]/40 hover:bg-[#f0f6f3]"
                  >
                    Directions
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-stone-500">
        Distances are by road and approximate. Brochure layout dimensions, block
        rates, and status markings are indicative — confirm final measurements
        and pricing directly with the promoter.
      </p>
    </section>
  );
}
