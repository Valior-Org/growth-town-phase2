import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function buildPrerenderedBody(siteUrl: string): string {
  return `
    <div style="max-width:1200px;margin:0 auto;padding:24px 16px;font-family:Inter,system-ui,sans-serif;color:#131e19;line-height:1.55;">
      <header style="border-bottom:1px solid #e5e2d9;padding-bottom:16px;margin-bottom:20px;">
        <h1 style="font-size:28px;font-weight:800;margin:0 0 6px;">Growth Town – Phase 2: DTCP-Approved Residential Plots in Padalam, GST Road (Chengalpattu)</h1>
        <p style="margin:0;color:#475569;font-size:14px;">6.32 acres · 176 plots (157,519 sq.ft total) · DTCP Approved 248/206 · Padalam Junction, Madurantakam Taluk, Chengalpattu District, Tamil Nadu 603308 · WhatsApp: +91 91501 28421</p>
        <nav aria-label="Primary sections" style="margin-top:12px;display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:600;">
          <a href="#map-viewport">Interactive 2D/3D Map</a>
          <a href="#inventory">Available Plots</a>
          <a href="#amenities">Amenities</a>
          <a href="#corridor-guide">Padalam &amp; GST Road Guide</a>
          <a href="#nearby">Nearby Connectivity</a>
          <a href="#faq">FAQ</a>
        </nav>
      </header>
      <main>
        <section id="inventory">
          <h2>Plot Blocks, Sizes &amp; Pricing Summary</h2>
          <p>Growth Town Phase 2 features 176 residential plots ranging from 321 sq.ft to 1,868.5 sq.ft (total extent 157,519 sq.ft across 6.32 acres), with 70 plots marked available on the Phase 2 layout sheet.</p>
          <table>
            <thead>
              <tr><th>Block</th><th>Plot Count</th><th>Indicative Rate / sq.ft</th></tr>
            </thead>
            <tbody>
              <tr><td>Premium Plots (Corner / Main Road)</td><td>25</td><td>₹2,590</td></tr>
              <tr><td>A-Block</td><td>91</td><td>₹2,490</td></tr>
              <tr><td>B-Block</td><td>59</td><td>₹2,390</td></tr>
              <tr><td>C-Block</td><td>1</td><td>₹2,290</td></tr>
            </tbody>
          </table>
          <p><a href="${siteUrl}/Growth-Town-Brochure.pdf">Download Official Growth Town Phase 2 Brochure (PDF)</a></p>
        </section>
        <section id="amenities">
          <h2>Amenities &amp; Infrastructure</h2>
          <ul>
            <li>40 ft, 33 ft &amp; 24 ft wide black-top avenue roads with kerbs</li>
            <li>Gated entrance arch with round-the-clock security cabin</li>
            <li>Solar LED street lights across internal layout roads</li>
            <li>Two landscaped parks (Park-1 &amp; Park-2) and green buffer strip</li>
            <li>Full-perimeter compound wall and potable groundwater</li>
          </ul>
        </section>
        <section id="corridor-guide">
          <h2>Plots for Sale in Padalam, Madurantakam &amp; Chengalpattu</h2>
          <p>Situated right off Padalam Junction Road adjacent to the elevated NH-32 (GST Road) Padalam vehicular underpass / flyover in Madurantakam Taluk, Chengalpattu District. Survey Nos. 125/1, 125/2A–2B, 125/3A–3D, 125/4, 125/5A–5C, 126/1, 126/2A–2E, 126/3, 126/4A–4C, 126/5, 126/8A &amp; 126/8B.</p>
          <p>Direct corridor connectivity toward Madurantakam (~11 km), Chengalpattu (~15 km), Mahindra World City, and Chennai International Airport (~54 km). Proposed regional projects such as Global City Madurantakam and industrial developments should be verified through official Tamil Nadu Government and NHAI notifications.</p>
          <p lang="ta"><strong>தமிழ் சுருக்கம்:</strong> குரோத் டவுன் – ஃபேஸ் 2 (Growth Town Phase 2): செங்கல்பட்டு மாவட்டம், மதுராந்தகம் தாலுகா, படாளம் ஜங்ஷன் மற்றும் ஜிஎஸ்டி சாலை (NH-32) அருகே 6.32 ஏக்கரில் DTCP அங்கீகரிக்கப்பட்ட (248/206) 176 வீட்டு மனைகள் (மொத்தம் 1,57,519 சதுர அடி). 40 அடி, 33 அடி, 24 அடி தார் சாலைகள், சோலார் தெருவிளக்குகள், இரண்டு பூங்காக்கள் மற்றும் சுற்றுச்சுவர் வசதிகளுடன்.</p>
        </section>
        <section id="nearby">
          <h2>Connectivity &amp; Nearby Landmarks</h2>
          <ul>
            <li>Padalam Junction Bus Stop (24/7 Services): 0.6 km · 2 min</li>
            <li>Padalam Railway Station (PTM): 0.8 km · 3 min</li>
            <li>GST Road / NH-32 Padalam Junction Flyover: 2.8 km · 5 min</li>
            <li>MCSM Higher Secondary School, Padalam: 1.2 km · 4 min</li>
            <li>Karpaga Vinayaga College &amp; Hospital: 3.8–4.2 km · 7–8 min</li>
            <li>Madurantakam Bus Stand: 11 km · 16 min</li>
            <li>Chengalpattu Junction (CGL): 15 km · 22 min</li>
            <li>Chennai International Airport (MAA): 54 km · 1 hr 5 min</li>
          </ul>
        </section>
        <section id="faq">
          <h2>Frequently Asked Questions</h2>
          <h3>Where is Growth Town – Phase 2 located?</h3>
          <p>Near Padalam Junction along the GST Road (NH-32) corridor in Madurantakam Taluk, Chengalpattu District, Tamil Nadu 603308.</p>
          <h3>What approval does Growth Town – Phase 2 hold?</h3>
          <p>The brochure references DTCP Approval 248/206 and RERA registration across 6.32 acres. Buyers should independently verify original approval orders before booking.</p>
          <h3>How many plots are available?</h3>
          <p>176 total plots (157,519 sq.ft) across Premium (25), A-Block (91), B-Block (59), and C-Block (1), with 70 plots marked available on the brochure layout.</p>
        </section>
      </main>
    </div>
  `.trim();
}

function buildStaticJsonLd(siteUrl: string): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Growth Town',
        alternateName: 'Growth Town by VIP Housing',
        description:
          'DTCP-approved (248/206) residential plotted development near Padalam Junction, Madurantakam Taluk, GST Road (NH-32), Chengalpattu District, Tamil Nadu.',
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
        areaServed: ['Padalam', 'Madurantakam', 'Chengalpattu', 'GST Road Corridor', 'Tamil Nadu'],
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
        '@type': 'RealEstateListing',
        name: 'Growth Town – Phase 2 DTCP Residential Plots in Padalam',
        description:
          '6.32-acre DTCP-approved (248/206) residential layout with 176 plots (157,519 sq.ft total) near Padalam Junction, Madurantakam Taluk, Chengalpattu District on GST Road (NH-32).',
        url: `${siteUrl}/`,
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(graph)}</script>`;
}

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
        ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        : 'noindex, nofollow, noarchive';

      const headTags = [
        `<meta name="robots" content="${robotsContent}" />`,
        `<meta name="googlebot" content="${robotsContent}" />`,
        allowIndexing ? `<link rel="canonical" href="${siteUrl}/" />` : '',
        allowIndexing ? `<link rel="alternate" hreflang="en-IN" href="${siteUrl}/" />` : '',
        allowIndexing ? `<link rel="alternate" hreflang="x-default" href="${siteUrl}/" />` : '',
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="Growth Town" />`,
        `<meta property="og:locale" content="en_IN" />`,
        `<meta property="og:title" content="Growth Town Phase 2 | DTCP Plots for Sale in Padalam, GST Road" />`,
        `<meta property="og:description" content="Explore 176 DTCP-approved (248/206) plots at Growth Town Phase 2 in Padalam, Madurantakam Taluk, Chengalpattu near GST Road (NH-32). Exact sq.ft (157,519 sq.ft), interactive 2D/3D layout & PDF brochure." />`,
        `<meta property="og:url" content="${siteUrl}/" />`,
        `<meta name="twitter:card" content="summary" />`,
        `<meta name="twitter:title" content="Growth Town Phase 2 | DTCP Plots in Padalam, GST Road" />`,
        `<meta name="twitter:description" content="176 DTCP-approved residential plots (6.32 acres, 157,519 sq.ft) near Padalam Junction, Madurantakam & Chengalpattu. Interactive 2D/3D layout & live availability." />`,
        allowIndexing ? buildStaticJsonLd(siteUrl) : '',
        gtmId
          ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');</script>`
          : '',
      ]
        .filter(Boolean)
        .join('\n    ');

      return html
        .replace('<!-- SEO_ENV_TAGS -->', headTags)
        .replace('<!-- SEO_PRERENDER_BODY -->', allowIndexing ? buildPrerenderedBody(siteUrl) : '');
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(distDir)) return;

      // 1. Environment-gated robots.txt (explicitly allow search & AI crawlers in production)
      const robotsTxt = allowIndexing
        ? [
            'User-agent: *',
            'Allow: /',
            'Disallow: /admin/',
            'Disallow: /api/',
            '',
            'User-agent: Googlebot',
            'Allow: /',
            '',
            'User-agent: Bingbot',
            'Allow: /',
            '',
            'User-agent: OAI-SearchBot',
            'Allow: /',
            '',
            'User-agent: GPTBot',
            'Allow: /',
            '',
            'User-agent: ChatGPT-User',
            'Allow: /',
            '',
            'User-agent: PerplexityBot',
            'Allow: /',
            '',
            'User-agent: ClaudeBot',
            'Allow: /',
            '',
            'User-agent: Applebot',
            'Allow: /',
            '',
            'User-agent: Applebot-Extended',
            'Allow: /',
            '',
            `Sitemap: ${siteUrl}/sitemap.xml`,
            '',
          ].join('\n')
        : ['User-agent: *', 'Disallow: /', ''].join('\n');
      fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');

      // 2. Cloudflare Workers Static Assets _headers (zero noindex in production)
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
        '/Growth-Town-Brochure.pdf',
        '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
        '',
        '/robots.txt',
        '  Cache-Control: public, max-age=300',
        '',
        '/sitemap.xml',
        '  Cache-Control: public, max-age=3600',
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
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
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
