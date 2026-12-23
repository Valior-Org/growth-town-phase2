/**
 * Central SEO architecture, keyword-to-URL mapping (anti-cannibalisation),
 * government development tracking model, and video/image SEO types.
 *
 * Routes marked `status: 'published'` are live indexable URLs.
 * Routes marked `status: 'planned'` are architectural blueprints — do NOT emit
 * empty placeholder pages or add them to sitemap.xml until verified content exists.
 */

export type DevelopmentStatus =
  | 'proposed'
  | 'announced'
  | 'approved'
  | 'tendered'
  | 'under-construction'
  | 'operational';

export interface SeoPageBlueprint {
  path: string;
  title: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: 'commercial' | 'transactional' | 'informational' | 'navigational' | 'local';
  lang: 'en-IN' | 'ta-IN';
  status: 'published' | 'planned';
  notes?: string;
}

export interface GovernmentDevelopmentRecord {
  id: string;
  name: string;
  authority: string;
  status: DevelopmentStatus;
  verifiedLocation: string;
  announcementDate?: string;
  officialReferenceUrl?: string;
  investmentAmountVerified?: string;
  employmentProjectionVerified?: string;
  lastVerifiedDate: string;
  regionalImplications: string;
  uncertainties: string;
  relatedPaths: string[];
}

export interface VideoSeoRecord {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  embedUrl: string;
  durationIso: string; // e.g., "PT3M25S"
  uploadDate: string;
  transcript: string;
}

export const KEYWORD_PAGE_MAP: SeoPageBlueprint[] = [
  {
    path: '/',
    title: 'Growth Town | Residential Plots for Sale in Padalam',
    primaryKeyword: 'plots for sale in Padalam',
    secondaryKeywords: [
      'Growth Town',
      'Growth Town Padalam',
      'Growth Town Phase 2',
      'Growth Town VIP Housing',
      'DTCP-approved plots in Padalam',
      'villa plots near Padalam Junction',
      'land near Padalam Railway Station',
    ],
    intent: 'commercial',
    lang: 'en-IN',
    status: 'published',
  },
  {
    path: '/projects/phase-2/',
    title: 'Growth Town Phase 2 | Layout, Sizes & Availability',
    primaryKeyword: 'Growth Town Phase 2 layout',
    secondaryKeywords: ['Growth Town plot price', '600 sqft residential plots', '800 sqft residential plots', '1000 sqft residential plots', 'corner plots', 'east-facing plots'],
    intent: 'transactional',
    lang: 'en-IN',
    status: 'planned',
    notes: 'Publish when dedicated Phase 2 SSR/SSG route is built; do not duplicate homepage.',
  },
  {
    path: '/locations/madurantakam/',
    title: 'Plots & Land for Sale in Madurantakam | Buyer Guide',
    primaryKeyword: 'land for sale in Madurantakam',
    secondaryKeywords: ['plots for sale in Madurantakam', 'Madurantakam land price'],
    intent: 'local',
    lang: 'en-IN',
    status: 'planned',
  },
  {
    path: '/locations/chengalpattu/',
    title: 'Residential Plots in Chengalpattu | Corridor Guide',
    primaryKeyword: 'residential plots in Chengalpattu',
    secondaryKeywords: ['Chengalpattu land price', 'Chengalpattu infrastructure development'],
    intent: 'local',
    lang: 'en-IN',
    status: 'planned',
  },
  {
    path: '/locations/gst-road/',
    title: 'Plots Near GST Road (NH-32) & Mahindra World City',
    primaryKeyword: 'plots near GST Road',
    secondaryKeywords: ['land near Mahindra World City', 'gated community plots near Chennai'],
    intent: 'local',
    lang: 'en-IN',
    status: 'planned',
  },
  {
    path: '/developments/global-city/',
    title: 'Global City Madurantakam | Verified Status Tracker',
    primaryKeyword: 'Global City Madurantakam',
    secondaryKeywords: ['Tamil Nadu Global City', 'Madurantakam government projects'],
    intent: 'informational',
    lang: 'en-IN',
    status: 'planned',
    notes: 'Requires official TN Government source URLs before publishing.',
  },
  {
    path: '/guides/dtcp-approval/',
    title: 'How to Verify DTCP & RERA Approval in Tamil Nadu',
    primaryKeyword: 'DTCP approval verification',
    secondaryKeywords: ['RERA registration verification', 'documents required to buy land', 'how to buy land in Tamil Nadu'],
    intent: 'informational',
    lang: 'en-IN',
    status: 'planned',
  },
  {
    path: '/tools/plot-cost-calculator/',
    title: 'Plot Cost, Registration & EMI Calculator | Tamil Nadu',
    primaryKeyword: 'land registration charges Tamil Nadu',
    secondaryKeywords: ['plot loan EMI calculator', 'down payment for buying land', 'guideline value vs market value'],
    intent: 'informational',
    lang: 'en-IN',
    status: 'planned',
  },
  {
    path: '/ta/',
    title: 'குரோத் டவுன் | படாளம் DTCP வீட்டு மனை விற்பனை',
    primaryKeyword: 'படாளத்தில் வீட்டு மனை விற்பனை',
    secondaryKeywords: [
      'மதுராந்தகத்தில் நிலம் விற்பனை',
      'செங்கல்பட்டில் வீட்டு மனை',
      'DTCP அங்கீகாரம் பெற்ற வீட்டு மனை',
      'நிலம் வாங்க தேவையான ஆவணங்கள்',
    ],
    intent: 'commercial',
    lang: 'ta-IN',
    status: 'planned',
    notes: 'Requires full human-reviewed Tamil translation & reciprocal hreflang before publishing.',
  },
];

/**
 * Only verified operational infrastructure is populated here.
 * Add proposed/announced projects ONLY after attaching official government URLs.
 */
export const VERIFIED_DEVELOPMENTS: GovernmentDevelopmentRecord[] = [
  {
    id: 'nh32-padalam-vup',
    name: 'Padalam Junction Vehicular Underpass (VUP) / Flyover',
    authority: 'National Highways Authority of India (NHAI)',
    status: 'operational',
    verifiedLocation: 'Padalam Junction, NH-32 (GST Road), Chengalpattu District',
    officialReferenceUrl: 'https://nhai.gov.in/',
    lastVerifiedDate: '2026-12-23',
    regionalImplications:
      'Grade-separated highway crossing with flanking 2-lane service roads reducing junction congestion between NH-32 through-traffic and local Padalam / Vedanthangal cross-traffic.',
    uncertainties: 'Future corridor widening schedules should be checked on official NHAI notices.',
    relatedPaths: ['/'],
  },
];

export const VERIFIED_VIDEOS: VideoSeoRecord[] = [];
