/**
 * Centralized environment-driven site & SEO configuration.
 * All canonical URLs, indexing directives, and analytics IDs derive from env vars.
 */
export interface SiteConfig {
  env: 'development' | 'production';
  siteUrl: string;
  allowIndexing: boolean;
  gtmId: string;
  ga4Id: string;
  clarityId: string;
}

const rawEnv = import.meta.env.PUBLIC_SITE_ENV;
const rawUrl = (import.meta.env.PUBLIC_SITE_URL || 'https://growth-town.valior.in').replace(
  /\/+$/,
  ''
);
const rawAllow = String(import.meta.env.PUBLIC_ALLOW_INDEXING || 'false').toLowerCase();

export const SITE_CONFIG: SiteConfig = {
  env: rawEnv === 'production' ? 'production' : 'development',
  siteUrl: rawUrl,
  allowIndexing: rawEnv === 'production' && rawAllow === 'true',
  gtmId: import.meta.env.PUBLIC_GTM_ID || '',
  ga4Id: import.meta.env.PUBLIC_GA4_ID || '',
  clarityId: import.meta.env.PUBLIC_CLARITY_ID || '',
};
