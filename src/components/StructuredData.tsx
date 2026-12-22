import { SITE_CONFIG } from '../config/siteConfig';
import { PROJECT_INFO } from '../data/locationData';
import type { PlotEnriched } from '../types';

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
          'Residential plotted development near Padalam Junction, GST Road (NH-32), Chengalpattu District, Tamil Nadu. Marketed via VALIOR authorised digital platform.',
        url: `${siteUrl}/`,
        logo: `${siteUrl}/brochure.jpg`,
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
            name: `${PROJECT_INFO.brandName} ${PROJECT_INFO.phase}`,
            item: `${siteUrl}/#inventory`,
          },
        ],
      },
      {
        '@type': 'ImageObject',
        contentUrl: `${siteUrl}/brochure.jpg`,
        name: 'Growth Town Phase 2 Layout Brochure',
        caption:
          'DTCP-approved (248/206) layout plan showing 176 plots across Premium, A-Block, B-Block, and C-Block near Padalam Junction.',
      },
      {
        '@type': 'RealEstateListing',
        name: `${PROJECT_INFO.brandName} – ${PROJECT_INFO.phase} Residential Plots`,
        description:
          'DTCP-approved (248/206) residential plots near Padalam Junction, GST Road (NH-32), Chengalpattu District, Tamil Nadu. Interactive 2D and 3D plot layout with transparent availability.',
        url: `${siteUrl}/`,
        image: `${siteUrl}/brochure.jpg`,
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
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
