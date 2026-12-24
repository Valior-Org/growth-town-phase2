import { ArrowUpRight } from 'lucide-react';

/**
 * Balanced full-width corridor guide — heading + key facts bar across the top,
 * followed by 3 equal-width open hairline columns (zero dead whitespace, zero cards).
 */
export function CorridorGuideSection() {
  return (
    <section
      id="corridor-guide"
      className="scroll-mt-24 border-t border-neutral-200 py-14 sm:py-20"
      aria-labelledby="corridor-guide-heading"
    >
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <h2
            id="corridor-guide-heading"
            className="font-display text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#111315] sm:text-4xl"
          >
            Padalam, Madurantakam &amp; Chengalpattu
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-500">
            Positioned in Madurantakam Taluk along the NH-32 (GST Road) corridor — connecting local rail and highway access with Chengalpattu and South Chennai.
          </p>
        </div>

        {/* Compact horizontal key-facts strip */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-l-2 border-[#111315] pl-4 text-xs">
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
              Extent
            </span>
            <span className="font-display font-bold tabular-nums text-[#111315]">
              6.32 Acres
            </span>
          </div>
          <div className="h-6 w-px bg-neutral-200" />
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
              Plots
            </span>
            <span className="font-display font-bold tabular-nums text-[#111315]">
              176 (157,519 sq.ft)
            </span>
          </div>
          <div className="h-6 w-px bg-neutral-200" />
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-neutral-400 uppercase">
              Taluk · PIN
            </span>
            <span className="font-display font-bold text-[#111315]">
              Madurantakam · 603308
            </span>
          </div>
        </div>
      </div>

      {/* 3 balanced open-ruled columns */}
      <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-3">
        <article className="border-t border-neutral-900/12 pt-5">
          <h3 className="font-display text-base font-bold tracking-tight text-[#111315]">
            Plots for sale in Padalam
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500">
            Located directly off Padalam Junction Road beside the elevated NH-32 (GST Road) vehicular underpass, within ~0.8 km of Padalam Railway Station, frequent bus routes, schools, and colleges. Internal roads span 40 ft, 33 ft, and 24 ft black-top avenues with solar street lighting.
          </p>
          <a
            href="#map-viewport"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#111315] underline decoration-neutral-300 underline-offset-4 transition hover:decoration-[#111315]"
          >
            Explore available plots
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </article>

        <article className="border-t border-neutral-900/12 pt-5">
          <h3 className="font-display text-base font-bold tracking-tight text-[#111315]">
            GST Road &amp; regional corridor
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500">
            Serves buyers comparing land for sale in Madurantakam and residential plots in Chengalpattu with straight highway access toward Mahindra World City, Chengalpattu Junction, and Chennai Airport. Verify proposed developments such as Global City Madurantakam directly through official government notifications.
          </p>
        </article>

        <article className="border-t border-neutral-900/12 pt-5">
          <h3 className="font-display text-base font-bold tracking-tight text-[#111315]">
            Survey numbers &amp; legal verification
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500">
            Situated across Survey Nos.{' '}
            <span className="tabular-nums text-neutral-700">
              125/1, 125/2A–2B, 125/3A–3D, 125/4, 125/5A–5C, 126/1, 126/2A–2E, 126/3, 126/4A–4C, 126/5, 126/8A &amp; 126/8B
            </span>
            . Roads and OSR park areas (Park-1 &amp; Park-2) are demarcated on the layout. Buyers should inspect original approval orders and surveyed dimensions before registration.
          </p>
        </article>
      </div>

      {/* Quiet full-width Tamil summary line */}
      <div lang="ta" className="mt-10 border-t border-neutral-200 pt-5">
        <p className="max-w-5xl text-xs leading-relaxed text-neutral-500">
          <strong className="text-[#111315]">தமிழ் சுருக்கம் — குரோத் டவுன் ஃபேஸ் 2:</strong>{' '}
          செங்கல்பட்டு மாவட்டம், மதுராந்தகம் தாலுகா, படாளம் ஜங்ஷன் மற்றும் ஜிஎஸ்டி சாலை (NH-32) அருகே 6.32 ஏக்கரில் DTCP அங்கீகரிக்கப்பட்ட (248/206) 176 வீட்டு மனைகள் (மொத்தம் 1,57,519 சதுர அடி). 40, 33, 24 அடி தார் சாலைகள், சோலார் தெருவிளக்குகள், இரண்டு பூங்காக்கள் மற்றும் சுற்றுச்சுவர் வசதிகளுடன்.
        </p>
      </div>
    </section>
  );
}
