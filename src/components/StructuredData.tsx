import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { PROJECT_INFO } from '../data/locationData';
import type { PlotEnriched } from '../types';
import { PROJECT_FAQS } from './FaqAndDisclosure';

interface StructuredDataProps {
  plots: PlotEnriched[];
}

const LD_SCRIPT_ID = 'gt-ld-json';

/**
 * Maintains ONE authoritative JSON-LD @graph in <head> (replacing the static
 * prerendered script on mount so there are never duplicate @id nodes).
 * Strictly truthful: zero fabricated ratings, reviews, or unverified RERA IDs.
 */
export function StructuredData({ plots }: StructuredDataProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const available = plots.filter((p) => p.status === 'available');
    const minPrice = available.length
      ? Math.min(...available.map((p) => p.totalPrice))
      : undefined;
    const maxPrice = available.length
      ? Math.max(...available.map((p) => p.totalPrice))
      : undefined;

    const siteUrl = SITE_CONFIG.siteUrl;

    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'Growth Town',
          alternateName: 'Growth Town by VIP Housing',
          description:
            'DTCP-approved (248/206) residential plotted development near Padalam Junction, Madurantakam Taluk, GST Road (NH-32), Chengalpattu District, Tamil Nadu. Marketed via VALIOR authorised digital platform.',
          url: `${siteUrl}/`,
          telephone: '+91-91501-28421',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Near Padalam Junction, GST Road (NH-32)',
            addressLocality: 'Padalam, Madurantakam Taluk',
            addressRegion: 'Tamil Nadu',
            postalCode: '603308',
            addressCountry: 'IN',
          },
          areaServed: [
            'Padalam',
            'Madurantakam',
            'Chengalpattu',
            'GST Road Corridor',
            'Tamil Nadu',
          ],
        },
        {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          url: `${siteUrl}/`,
          name: 'Growth Town – Phase 2',
          inLanguage: 'en-IN',
          publisher: { '@id': `${siteUrl}/#organization` },
        },
        {
          '@type': 'WebPage',
          '@id': `${siteUrl}/#webpage`,
          url: `${siteUrl}/`,
          name: 'Growth Town | Residential Plots for Sale in Padalam',
          description:
            'Explore Growth Town residential plots near Padalam Junction, Chengalpattu. View current prices, available plots, interactive 3D layouts and book a site visit.',
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${siteUrl}/#website` },
          about: { '@id': `${siteUrl}/#place` },
          dateModified: '2026-12-23',
        },
        {
          '@type': 'Place',
          '@id': `${siteUrl}/#place`,
          name: 'Growth Town – Phase 2, Padalam',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Near Padalam Junction, GST Road (NH-32)',
            addressLocality: 'Padalam, Madurantakam Taluk',
            addressRegion: 'Tamil Nadu',
            postalCode: '603308',
            addressCountry: 'IN',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: 12.605424,
            longitude: 79.921098,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${siteUrl}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: `${PROJECT_INFO.brandName} ${PROJECT_INFO.phase} – Padalam Plots`,
              item: `${siteUrl}/#map-viewport`,
            },
          ],
        },
        {
          '@type': 'RealEstateListing',
          name: `${PROJECT_INFO.brandName} – ${PROJECT_INFO.phase} Residential Plots in Padalam`,
          description:
            '6.32-acre DTCP-approved (248/206) residential plotted layout with 176 plots (157,519 sq.ft total) near Padalam Junction, Madurantakam Taluk, Chengalpattu District on GST Road (NH-32).',
          url: `${siteUrl}/`,
          ...(minPrice && maxPrice
            ? {
                offers: {
                  '@type': 'AggregateOffer',
                  priceCurrency: 'INR',
                  lowPrice: minPrice,
                  highPrice: maxPrice,
                  offerCount: available.length,
                  availability: 'https://schema.org/InStock',
                },
              }
            : {}),
        },
        {
          '@type': 'FAQPage',
          mainEntity: PROJECT_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    };

    let script = document.getElementById(LD_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = LD_SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(graph);
  }, [plots]);

  return null;
}
