import { ArrowUpRight } from 'lucide-react';
import { LOCATION_CATEGORIES } from '../data/locationData';
import { trackEvent } from '../utils/analytics';

const COLUMN_GROUPS: string[][] = [
  ['highway', 'rail', 'airport'], // 2 + 3 + 1 = 6 items
  ['bus', 'hospital'], // 3 + 3 = 6 items
  ['school', 'college'], // 2 + 3 = 5 items
];

/**
 * Balanced 3-column open-ruled connectivity directory.
 * Full-width header above three equal-height typographic columns (6 / 6 / 5 items)
 * — zero giant empty void, zero orphan cards, zero floating boxes.
 */
export function LocationSection() {
  const byId = new Map(LOCATION_CATEGORIES.map((c) => [c.id, c]));

  return (
    <section
      id="nearby"
      className="scroll-mt-24 border-t border-neutral-200 py-14 sm:py-20"
    >
      <div>
        <h2 className="font-display text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#111315] sm:text-4xl">
          Location &amp; connectivity
        </h2>
        <p className="mt-2 max-w-xl text-sm text-neutral-500">
          Beside the Padalam Junction flyover on NH-32 — click any landmark to open Google Maps directions.
        </p>
      </div>

      {/* Three balanced open hairline columns (zero dead whitespace) */}
      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {COLUMN_GROUPS.map((groupIds, colIdx) => (
          <div key={colIdx} className="space-y-8">
            {groupIds.map((id) => {
              const cat = byId.get(id);
              if (!cat) return null;
              return (
                <div key={cat.id} className="border-t border-neutral-900/12 pt-4">
                  <h3 className="text-[11px] font-semibold tracking-[0.14em] text-neutral-400 uppercase">
                    {cat.title}
                  </h3>
                  <ul className="mt-3 divide-y divide-neutral-100">
                    {cat.items.map((item) => (
                      <li key={item.name}>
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
                          className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 transition sm:min-h-0 sm:items-baseline"
                        >
                          <span className="text-[13px] font-medium leading-snug text-[#111315] decoration-neutral-300 underline-offset-4 group-hover:underline">
                            {item.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-neutral-500">
                            <span className="font-semibold text-[#111315]">
                              {item.duration}
                            </span>
                            <span className="text-neutral-300">·</span>
                            <span>{item.distance}</span>
                            <ArrowUpRight className="h-3 w-3 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111315]" />
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
