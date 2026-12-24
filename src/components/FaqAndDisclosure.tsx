import { Plus } from 'lucide-react';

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

/**
 * Centered single-column FAQ accordion following standard UI readability principles:
 * optimal ~68ch line measure, item-owned bottom rules (no stretched grid borders),
 * and native smooth +/- affordance.
 */
export function FaqAndDisclosure() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 border-t border-neutral-200 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#111315] sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-2.5 text-sm text-neutral-500">
            Clear answers on location, approvals, road widths, pricing, and visiting Growth Town – Phase 2.
          </p>
        </div>

        <div className="mt-10 border-t border-neutral-200">
          {PROJECT_FAQS.map((item) => (
            <details
              key={item.q}
              name="growth-town-faq"
              className="group border-b border-neutral-200"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[15px] font-medium text-[#111315] transition hover:text-[#4c779e] [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <Plus
                  className="h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-200 group-open:rotate-45 group-open:text-[#111315]"
                  strokeWidth={1.75}
                />
              </summary>
              <p className="max-w-2xl pb-5 pr-8 text-sm leading-relaxed text-neutral-500">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
