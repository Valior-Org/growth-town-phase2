/**
 * Privacy-safe analytics event dispatcher.
 * Never pass PII (name, phone, email, address, free-text notes) into trackEvent.
 */
export type TrackEventName =
  | 'view_project_page'
  | 'switch_map_mode'
  | 'select_plot'
  | 'filter_plots'
  | 'compare_plots'
  | 'use_calculator'
  | 'download_brochure'
  | 'click_whatsapp'
  | 'click_phone'
  | 'click_directions'
  | 'submit_enquiry'
  | 'open_promoter_panel';

type SafeParam = string | number | boolean | null | undefined;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

const BLOCKED_KEYS = new Set(['name', 'phone', 'mobile', 'email', 'note', 'message', 'address']);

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
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    timestamp: new Date().toISOString(),
    ...sanitized,
  });
}
