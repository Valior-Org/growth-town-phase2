import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function createSeoBuildPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), 'PUBLIC_');
  const siteEnv = env.PUBLIC_SITE_ENV === 'production' ? 'production' : 'development';
  const siteUrl = (env.PUBLIC_SITE_URL || 'https://growth-town.valior.in').replace(/\/+$/, '');
  const allowIndexing =
    siteEnv === 'production' && String(env.PUBLIC_ALLOW_INDEXING || 'false').toLowerCase() === 'true';
  const gtmId = (env.PUBLIC_GTM_ID || '').trim();

  return {
    name: 'growth-town-seo-env',
    transformIndexHtml(html) {
      const robotsContent = allowIndexing
        ? 'index, follow, max-image-preview:large, max-snippet:-1'
        : 'noindex, nofollow, noarchive';

      const headTags = [
        `<meta name="robots" content="${robotsContent}" />`,
        allowIndexing ? `<link rel="canonical" href="${siteUrl}/" />` : '',
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="Growth Town" />`,
        `<meta property="og:title" content="Growth Town – Phase 2 | Plots Near Padalam Junction" />`,
        `<meta property="og:description" content="Explore DTCP-approved (248/206) plots at Growth Town Phase 2 near Padalam Junction, GST Road (NH-32). View interactive 2D & 3D plot layouts, dimensions, pricing, and availability." />`,
        `<meta property="og:url" content="${siteUrl}/" />`,
        `<meta property="og:image" content="${siteUrl}/brochure.jpg" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="Growth Town – Phase 2 | Plots Near Padalam Junction" />`,
        `<meta name="twitter:description" content="Interactive 2D & 3D plot layout, pricing table, EMI & Tamil Nadu registration calculators for Growth Town Phase 2 near Padalam Junction." />`,
        `<meta name="twitter:image" content="${siteUrl}/brochure.jpg" />`,
        gtmId
          ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');</script>`
          : '',
      ]
        .filter(Boolean)
        .join('\n    ');

      return html.replace('<!-- SEO_ENV_TAGS -->', headTags);
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(distDir)) return;

      // 1. Environment-gated robots.txt
      const robotsTxt = allowIndexing
        ? [
            'User-agent: *',
            'Allow: /',
            '',
            `Sitemap: ${siteUrl}/sitemap.xml`,
            '',
          ].join('\n')
        : ['User-agent: *', 'Disallow: /', ''].join('\n');
      fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');

      // 2. Cloudflare Workers Static Assets _headers
      const headers = [
        '/*',
        '  X-Content-Type-Options: nosniff',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  X-Frame-Options: SAMEORIGIN',
        allowIndexing ? '' : '  X-Robots-Tag: noindex, nofollow, noarchive',
        '',
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
        '/brochure.jpg',
        '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
        '',
        '/',
        '  Cache-Control: public, max-age=300, stale-while-revalidate=600',
        '',
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n');
      fs.writeFileSync(path.join(distDir, '_headers'), headers, 'utf-8');

      // 3. Emit sitemap.xml ONLY when indexing is explicitly enabled
      const sitemapPath = path.join(distDir, 'sitemap.xml');
      if (allowIndexing) {
        const lastmod = new Date().toISOString().slice(0, 10);
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${siteUrl}/brochure.jpg</image:loc>
      <image:title>Growth Town Phase 2 Plot Layout Brochure – Padalam Junction</image:title>
      <image:caption>Approved plot layout map showing 176 plots across Premium, A-Block, B-Block, and C-Block near Padalam Junction, GST Road (NH-32).</image:caption>
    </image:image>
  </url>
</urlset>
`;
        fs.writeFileSync(sitemapPath, xml, 'utf-8');
      } else if (fs.existsSync(sitemapPath)) {
        fs.unlinkSync(sitemapPath);
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  envPrefix: ['VITE_', 'PUBLIC_'],
  plugins: [react(), tailwindcss(), createSeoBuildPlugin(mode)],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
}));
