import { ArrowRight, Building2, FileText, MapPin, ShieldCheck } from 'lucide-react';

interface CorridorGuideSectionProps {
  onOpenBrochure: () => void;
}

export function CorridorGuideSection({ onOpenBrochure }: CorridorGuideSectionProps) {
  return (
    <section
      id="corridor-guide"
      className="scroll-mt-20 border-t border-stone-200/80 py-10"
      aria-labelledby="corridor-guide-heading"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
            Location & Regional Context · GST Road (NH-32)
          </div>
          <h2
            id="corridor-guide-heading"
            className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl"
          >
            Plots in Padalam, Madurantakam & Chengalpattu
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone-600">
            Growth Town – Phase 2 spans <strong>6.32 acres</strong> (176 plots,{' '}
            <strong>157,519 sq.ft</strong> total) in Madurantakam Taluk, Chengalpattu District —
            directly connected to Padalam Junction and the NH-32 (GST Road) corridor.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenBrochure}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#145a3e]/30 bg-[#f0f6f3] px-3.5 py-2 text-xs font-semibold text-[#145a3e] transition hover:bg-[#e2efe8]"
        >
          <FileText className="h-3.5 w-3.5" />
          Download Layout PDF
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Card 1: Padalam & GST Road */}
        <article className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
          <div className="flex items-center gap-2 text-[#145a3e]">
            <MapPin className="h-4 w-4" />
            <h3 className="font-display text-sm font-bold text-[#131e19]">
              Plots for sale in Padalam
            </h3>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-stone-600">
            Located right off <strong>Padalam Junction Road</strong> next to the elevated{' '}
            <strong>NH-32 (GST Road)</strong> Padalam vehicular underpass / flyover, Growth Town
            Phase 2 offers quick access to Padalam Railway Station (~0.8 km), bus services, and
            established schools and colleges. Every plot features wide 40 ft, 33 ft, or 24 ft
            black-top roads, solar street lights, and a perimeter compound wall.
          </p>
          <a
            href="#inventory"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#145a3e] hover:underline"
          >
            Check available plots <ArrowRight className="h-3 w-3" />
          </a>
        </article>

        {/* Card 2: Madurantakam & Chengalpattu Corridor */}
        <article className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
          <div className="flex items-center gap-2 text-[#145a3e]">
            <Building2 className="h-4 w-4" />
            <h3 className="font-display text-sm font-bold text-[#131e19]">
              GST Road, Mahindra World City & regional growth
            </h3>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-stone-600">
            Buyers looking for <strong>land for sale in Madurantakam</strong> or{' '}
            <strong>residential plots in Chengalpattu</strong> use the GST Road (NH-32) corridor
            for connectivity toward <strong>Mahindra World City</strong>, Chengalpattu Junction,
            and Chennai International Airport. Nearby proposed initiatives — such as{' '}
            <strong>Global City Madurantakam</strong> and regional industrial/government
            infrastructure — should always be verified against official Tamil Nadu Government
            and NHAI notifications; they are not guaranteed timelines or appreciation claims.
          </p>
          <a
            href="#nearby"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#145a3e] hover:underline"
          >
            View distances & directions <ArrowRight className="h-3 w-3" />
          </a>
        </article>

        {/* Card 3: Approvals & Survey Details */}
        <article className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(20,33,28,0.04)]">
          <div className="flex items-center gap-2 text-[#145a3e]">
            <ShieldCheck className="h-4 w-4" />
            <h3 className="font-display text-sm font-bold text-[#131e19]">
              DTCP-approved plots & survey details
            </h3>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-stone-600">
            The Phase 2 layout references <strong>DTCP Approval 248/206</strong> and RERA
            registration, situated across 6.32 acres in Survey Nos.{' '}
            <span className="tabular-nums">
              125/1, 125/2A–2B, 125/3A–3D, 125/4, 125/5A–5C, 126/1, 126/2A–2E, 126/3, 126/4A–4C,
              126/5, 126/8A &amp; 126/8B
            </span>
            . Roads and OSR (Park-1 &amp; Park-2) are demarcated on the layout. Buyers should
            verify original approval documents and exact plot measurements prior to registration.
          </p>
          <a
            href="#faq"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#145a3e] hover:underline"
          >
            Read buyer FAQs <ArrowRight className="h-3 w-3" />
          </a>
        </article>
      </div>

      {/* Natural Bilingual Tamil Summary for Tamil property searches */}
      <div
        lang="ta"
        className="mt-4 rounded-2xl border border-stone-200/80 bg-[#f8f6f1] px-5 py-4 text-xs leading-relaxed text-stone-700"
      >
        <div className="font-display text-[11px] font-bold tracking-wider text-[#145a3e] uppercase">
          தமிழ் சுருக்கம் · Growth Town Phase 2
        </div>
        <p className="mt-1.5">
          <strong>குரோத் டவுன் – ஃபேஸ் 2 (Growth Town Phase 2)</strong>: செங்கல்பட்டு மாவட்டம்,
          மதுராந்தகம் தாலுகா, <strong>படாளம் ஜங்ஷன் (Padalam Junction)</strong> மற்றும்{' '}
          <strong>ஜிஎஸ்டி சாலை (GST Road / NH-32)</strong> அருகே 6.32 ஏக்கர் பரப்பளவில்{' '}
          <strong>DTCP அங்கீகரிக்கப்பட்ட (248/206)</strong> 176 வீட்டு மனைகள் (மொத்தம் 1,57,519
          சதுர அடி). 40 அடி, 33 அடி மற்றும் 24 அடி தார் சாலைகள், சோலார் தெருவிளக்குகள், இரண்டு
          பூங்காக்கள் மற்றும் சுற்றுச்சுவருடன் கூடிய பாதுகாப்பான வீட்டு மனைப் பிரிவு. கிடைக்கும்
          மனைகளின் விவரங்களை 2D / 3D வரைபடத்தில் உடனடியாகப் பார்க்கலாம்.
        </p>
      </div>
    </section>
  );
}
