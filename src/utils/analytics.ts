/**
 * Privacy-safe, type-safe Google Tag Manager dataLayer utility.
 *
 * - Never sends PII (names, phone numbers, email addresses, free-text notes, addresses)
 *   in event parameters or tracked URLs.
 * - Never throws or interrupts website functionality if tracking is blocked/unavailable.
 * - Deduplicates rapid identical pushes caused by re-renders or double-clicks.
 */
export type TrackEventName =
  | 'select_plot'
  | 'view_plot_details'
  | 'click_whatsapp'
  | 'click_call'
  | 'download_brochure'
  | 'generate_lead'
  | 'book_site_visit'
  | 'get_directions'
  | 'switch_3d_view'
  | 'switch_2d_view'
  | 'apply_plot_filter'
  | 'search_plot'
  | 'property_video_play'
  | 'property_video_complete'
  | 'share_property';

export type SafeParam = string | number | boolean | null | undefined;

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
  'fullname',
  'first_name',
  'last_name',
  'phone',
  'phone_number',
  'mobile',
  'tel',
  'whatsapp',
  'email',
  'mail',
  'note',
  'notes',
  'message',
  'address',
  'user_id',
]);

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d[\s-]?){10,}/;

const ATTRIBUTION_KEY = 'gt_attribution_v1';
const DEDUPE_MS = 800;
const recentEvents = new Map<string, number>();

function isSafeStringValue(val: string): boolean {
  return !EMAIL_RE.test(val) && !PHONE_RE.test(val);
}

function stripPiiFromUrl(rawUrl: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    for (const key of [...parsed.searchParams.keys()]) {
      const lower = key.toLowerCase();
      const val = parsed.searchParams.get(key) || '';
      if (BLOCKED_KEYS.has(lower) || !isSafeStringValue(val)) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.origin === window.location.origin
      ? `${parsed.pathname}${parsed.search}`
      : `${parsed.origin}${parsed.pathname}`;
  } catch {
    return undefined;
  }
}

export function getAttribution(): AttributionContext {
  if (typeof window === 'undefined') return {};
  try {
    const existing = sessionStorage.getItem(ATTRIBUTION_KEY);
    if (existing) return JSON.parse(existing) as AttributionContext;

    const params = new URLSearchParams(window.location.search);
    const safeUtm = (key: string): string | undefined => {
      const v = params.get(key);
      return v && isSafeStringValue(v) ? v.slice(0, 80) : undefined;
    };

    const ctx: AttributionContext = {
      landing_page: stripPiiFromUrl(window.location.href),
      referrer: stripPiiFromUrl(document.referrer),
      utm_source: safeUtm('utm_source'),
      utm_medium: safeUtm('utm_medium'),
      utm_campaign: safeUtm('utm_campaign'),
      utm_term: safeUtm('utm_term'),
      utm_content: safeUtm('utm_content'),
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
  try {
    const sanitized: Record<string, SafeParam> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined) continue;
      if (BLOCKED_KEYS.has(k.toLowerCase())) continue;
      if (typeof v === 'string' && !isSafeStringValue(v)) continue;
      sanitized[k] = v;
    }

    // Deduplicate identical pushes triggered by re-renders or rapid double-clicks
    const sig = `${event}:${JSON.stringify(sanitized)}`;
    const now = Date.now();
    const prev = recentEvents.get(sig);
    if (prev && now - prev < DEDUPE_MS) return;
    recentEvents.set(sig, now);

    const payload: Record<string, unknown> = {
      event,
      project_phase: 'phase-2',
      ...getAttribution(),
      ...sanitized,
    };

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  } catch {
    // Tracking must never interrupt site functionality
  }
}

export function trackVideoPlay(videoTitle: string, videoId: string): void {
  trackEvent('property_video_play', { video_title: videoTitle, video_id: videoId });
}

export function trackVideoComplete(videoTitle: string, videoId: string): void {
  trackEvent('property_video_complete', { video_title: videoTitle, video_id: videoId });
}
