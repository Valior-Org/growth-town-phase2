import { ChevronDown, Info } from 'lucide-react';
import { PROJECT_INFO } from '../data/locationData';

export const PROJECT_FAQS = [
  {
    q: 'Where is Growth Town – Phase 2 located?',
    a: 'Growth Town – Phase 2 is located near Padalam Junction along the GST Road (NH-32) corridor in Madurantakam Taluk, Chengalpattu District, Tamil Nadu (PIN 603308), with direct access via Padalam Junction Road and proximity to Padalam Railway Station (~0.8 km).',
  },
  {
    q: 'What approval and survey details apply to Growth Town – Phase 2?',
    a: 'The brochure covers 6.32 acres in Madurantakam Taluk (Survey Nos. 125/1, 125/2A–2B, 125/3A–3D, 125/4, 125/5A–5C, 126/1, 126/2A–2E, 126/3, 126/4A–4C, 126/5, 126/8A & 126/8B) and references DTCP Approval 248/206 and RERA registration. Buyers should independently verify the official DTCP layout order and exact RERA registration ID before booking or registration.',
  },
  {
    q: 'How many plots and blocks are in the layout?',
    a: 'The layout contains 176 plots (numbered #1 to #176, totaling 157,519 sq.ft) organized into Premium corner/main-road plots (25), A-Block (91), B-Block (59), and C-Block (1), along with two dedicated parks (Park-1 and Park-2), an Owner’s Use parcel, TANGEDCO utility space, and a Local Body area.',
  },
  {
    q: 'How is connectivity to Madurantakam, Chengalpattu, GST Road, and Mahindra World City?',
    a: 'Growth Town Phase 2 sits directly off the NH-32 (GST Road) corridor via the Padalam Junction flyover/underpass, connecting southward toward Madurantakam (~11 km) and northward toward Chengalpattu (~15 km), Mahindra World City, and Chennai International Airport (~54 km). Proposed regional projects such as Global City Madurantakam should be checked against official government updates.',
  },
  {
    q: 'What are the road widths inside Growth Town – Phase 2?',
    a: 'The master plan includes a 40 ft wide main boulevard connecting from the Grand Entrance Arch, a 33 ft wide central spine road, and 24 ft wide internal black-top avenue roads with solar street lights and perimeter compound walls.',
  },
  {
    q: 'Are the prices shown on the website final?',
    a: 'Prices shown use the brochure block rates (Premium ₹2,590/sq.ft, A-Block ₹2,490/sq.ft, B-Block ₹2,390/sq.ft, C-Block ₹2,290/sq.ft indicative) and the exact sq.ft values from the Growth Town Phase 2 plot sheet (157,519 sq.ft total). Confirm exact surveyed dimensions, PLC, registration charges, and final pricing directly with the promoter.',
  },
  {
    q: 'Do I need to install an app or log in to inspect plots?',
    a: 'No. Every plot’s area, road width, facing, estimated price, and current availability are freely readable in the HTML inventory table, the instant 2D SVG map, and the interactive 3D layout right in your browser.',
  },
];

export function FaqAndDisclosure() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-stone-200/80 py-10">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#145a3e] uppercase">
            Buyer Questions · Factual Answers
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-[#131e19] sm:text-3xl">
            Frequently asked questions
          </h2>
          <div className="mt-5 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
            {PROJECT_FAQS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold text-[#131e19] transition hover:bg-[#faf9f6]">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="border-t border-stone-100 bg-[#faf9f6] px-5 py-3.5 text-xs leading-relaxed text-stone-600">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        {/* Entity Relationship & Legal Verification Disclosure */}
        <aside className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-[#f8f6f1] p-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#8a6423] uppercase">
              <Info className="h-3.5 w-3.5" />
              About &amp; Disclosure
            </div>
            <h3 className="mt-2 font-display text-lg font-extrabold text-[#131e19]">
              Project Developer &amp; Digital Platform
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              <strong>Growth Town – Phase 2</strong> (near Padalam Junction, GST Road / NH-32)
              is a plotted development by <strong>VIP Housing</strong>. This interactive 2D/3D
              property explorer is operated as an authorised digital marketing platform by{' '}
              <strong>VALIOR</strong>.
            </p>
            <dl className="mt-4 divide-y divide-stone-200/80 border-y border-stone-200/80 text-xs">
              <div className="flex justify-between py-2">
                <dt className="text-stone-500">Approval Reference</dt>
                <dd className="font-semibold text-[#131e19]">{PROJECT_INFO.dtcpNumber}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-stone-500">Total Extent</dt>
                <dd className="font-semibold tabular-nums text-[#131e19]">
                  6.32 Acres · 157,519 sq.ft
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-stone-500">RERA Status</dt>
                <dd className="font-semibold text-[#131e19]">
                  {PROJECT_INFO.reraStatus} (verify ID)
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-stone-500">Location</dt>
                <dd className="text-right font-semibold text-[#131e19]">
                  Padalam, Madurantakam, Chengalpattu 603308
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-stone-500">Last Layout Review</dt>
                <dd className="font-semibold tabular-nums text-[#131e19]">23 Dec 2026</dd>
              </div>
            </dl>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
            Information shown is indicative and does not guarantee property appreciation or
            represent proposed public infrastructure as completed. Verify all legal documents,
            survey dimensions, and final pricing directly with the developer before purchase.
          </p>
        </aside>
      </div>
    </section>
  );
}
