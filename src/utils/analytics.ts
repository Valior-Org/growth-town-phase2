/**
 * Privacy-safe analytics & lead attribution dispatcher.
 * Never sends PII (name, phone, email, note, message, address) to analytics platforms.
 * Works with GTM dataLayer, GA4 gtag (when configured), and deduplicates rapid repeats.
 */
export type TrackEventName =
  | 'view_project'
  | 'view_project_page'
  | 'view_plot'
  | 'select_plot'
  | 'switch_map_mode'
  | 'filter_plots'
  | 'check_availability'
  | 'compare_plots'
  | 'calculate_plot_cost'
  | 'calculate_emi'
  | 'use_calculator'
  | 'download_brochure'
  | 'view_approval_document'
  | 'click_whatsapp'
  | 'click_call'
  | 'get_directions'
  | 'click_directions'
  | 'request_callback'
  | 'generate_lead'
  | 'submit_enquiry'
  | 'book_site_visit'
  | 'open_promoter_panel';

type SafeParam = string | number | boolean | null | undefined;

export interface AttributionContext {
  landing_page?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

const BLOCKED_KEYS = new Set([
  'name',
  'full_name',
  'phone',
  'mobile',
  'email',
  'note',
  'message',
  'address',
]);

const ATTRIBUTION_KEY = 'gt_attribution_v1';
const recentEvents = new Map<string, number>();

export function getAttribution(): AttributionContext {
  if (typeof window === 'undefined') return {};
  try {
    const existing = sessionStorage.getItem(ATTRIBUTION_KEY);
    if (existing) return JSON.parse(existing) as AttributionContext;

    const params = new URLSearchParams(window.location.search);
    const ctx: AttributionContext = {
      landing_page: window.location.pathname,
      referrer: document.referrer || undefined,
      utm_source: params.get('utm_source') || undefined,
      utm_medium: params.get('utm_medium') || undefined,
      utm_campaign: params.get('utm_campaign') || undefined,
      utm_term: params.get('utm_term') || undefined,
      utm_content: params.get('utm_content') || undefined,
    };
    sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(ctx));
    return ctx;
  } catch {
    return {};
  }
}

export function trackEvent(
  event: TrackEventName,
  params: Record<string, SafeParam> = {}
): void {
  if (typeof window === 'undefined') return;

  const sanitized: Record<string, SafeParam> = {};
  for (const [k, v] of Object.entries(params)) {
    if (BLOCKED_KEYS.has(k.toLowerCase())) continue;
    if (v !== undefined) sanitized[k] = v;
  }

  // Deduplicate identical events fired within 600ms
  const sig = `${event}:${JSON.stringify(sanitized)}`;
  const now = Date.now();
  const prev = recentEvents.get(sig);
  if (prev && now - prev < 600) return;
  recentEvents.set(sig, now);

  const payload: Record<string, unknown> = {
    event,
    timestamp: new Date().toISOString(),
    ...getAttribution(),
    ...sanitized,
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);

  if (typeof window.gtag === 'function') {
    window.gtag('event', event, sanitized);
  }
}
