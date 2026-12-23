import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';

export interface SeoHeadProps {
  title: string;
  description: string;
  path?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  lang?: 'en-IN' | 'ta-IN';
  alternateTaPath?: string;
  alternateEnPath?: string;
  noindex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  reviewer?: string;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Reusable dynamic SEO metadata manager for React pages/routes.
 * Uses the canonical production origin, avoids obsolete meta keywords,
 * and respects environment-level indexing controls.
 */
export function SeoHead({
  title,
  description,
  path = '/',
  ogType = 'website',
  ogImage,
  lang = 'en-IN',
  alternateTaPath,
  alternateEnPath,
  noindex = false,
  publishedTime,
  modifiedTime,
  author,
  reviewer,
}: SeoHeadProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${SITE_CONFIG.siteUrl}${normalizedPath}`;
    const canIndex = SITE_CONFIG.allowIndexing && !noindex;
    const robots = canIndex
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow, noarchive';

    document.documentElement.lang = lang;
    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertMeta('name', 'googlebot', robots);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', 'Growth Town');
    upsertMeta('property', 'og:locale', lang === 'ta-IN' ? 'ta_IN' : 'en_IN');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:card', ogImage ? 'summary_large_image' : 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
      upsertMeta('name', 'twitter:image', ogImage);
    }
    if (publishedTime) upsertMeta('property', 'article:published_time', publishedTime);
    if (modifiedTime) upsertMeta('property', 'article:modified_time', modifiedTime);
    if (author) upsertMeta('name', 'author', author);
    if (reviewer) upsertMeta('name', 'reviewer', reviewer);

    if (canIndex) {
      upsertLink('canonical', canonicalUrl);
      if (alternateEnPath) {
        upsertLink('alternate', `${SITE_CONFIG.siteUrl}${alternateEnPath}`, 'en-IN');
      } else {
        upsertLink('alternate', canonicalUrl, lang);
      }
      if (alternateTaPath) {
        upsertLink('alternate', `${SITE_CONFIG.siteUrl}${alternateTaPath}`, 'ta-IN');
      }
      upsertLink('alternate', `${SITE_CONFIG.siteUrl}${alternateEnPath || normalizedPath}`, 'x-default');
    }
  }, [
    title,
    description,
    path,
    ogType,
    ogImage,
    lang,
    alternateTaPath,
    alternateEnPath,
    noindex,
    publishedTime,
    modifiedTime,
    author,
    reviewer,
  ]);

  return null;
}
