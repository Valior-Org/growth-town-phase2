import { SITE_CONFIG } from '../config/siteConfig';
import { PROJECT_INFO } from '../data/locationData';
import type { PlotEnriched } from '../types';
import { PROJECT_FAQS } from './FaqAndDisclosure';

interface StructuredDataProps {
  plots: PlotEnriched[];
}

/**
 * Emits strictly truthful JSON-LD structured data matching visible page content.
 * No fabricated ratings, reviews, fake addresses, or unverified RERA IDs.
 */
export function StructuredData({ plots }: StructuredDataProps) {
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
            item: `${siteUrl}/#inventory`,
          },
        ],
      },
      {
        '@type': 'RealEstateListing',
        name: `${PROJECT_INFO.brandName} – ${PROJECT_INFO.phase} DTCP Residential Plots in Padalam`,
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

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
