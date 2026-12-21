import {
  Bus,
  ExternalLink,
  GraduationCap,
  Hospital,
  MapPin,
  Plane,
  Route,
  School,
  TrainFront,
} from 'lucide-react';
import { LOCATION_CATEGORIES } from '../data/locationData';
import type { LocationCategory } from '../types';

function CategoryIcon({ icon }: { icon: LocationCategory['icon'] }) {
  const cls = 'h-4 w-4 text-emerald-700';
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
            <MapPin className="h-3.5 w-3.5" />
            Padalam Junction · GST Road (NH-32)
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Location advantages
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Quick road access to highways, hospitals, colleges, rail & bus hubs
            near Padalam Junction.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {LOCATION_CATEGORIES.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
                <CategoryIcon icon={cat.icon} />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {cat.title}
              </h3>
            </div>
            <ul className="mt-3 space-y-2.5">
              {cat.items.map((item) => (
                <li
                  key={item.name}
                  className="flex items-start justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium leading-snug text-slate-800">
                      {item.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {item.distance}
                      </span>
                      <span>·</span>
                      <span>{item.duration}</span>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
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

      <p className="mt-4 text-xs text-slate-500">
        Distances are by road and approximate. Brochure layout dimensions, block
        rates, and status markings are indicative — confirm final measurements
        and pricing directly with the promoter.
      </p>
    </section>
  );
}
