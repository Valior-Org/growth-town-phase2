interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const PRODUCTION_HOST = 'growthtown.co.in';
const WWW_HOST = 'www.growthtown.co.in';

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Page Not Found | Growth Town</title>
    <meta name="robots" content="noindex, nofollow" />
    <style>
      body{font-family:Inter,system-ui,sans-serif;background:#f4f2ec;color:#131e19;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}
      a{display:inline-block;margin-top:16px;padding:10px 20px;background:#145a3e;color:#fff;text-decoration:none;border-radius:10px;font-weight:600}
    </style>
  </head>
  <body>
    <main>
      <h1>404 – Page Not Found</h1>
      <p>The page you are looking for does not exist on Growth Town.</p>
      <a href="/">Back to Growth Town Phase 2</a>
    </main>
  </body>
</html>`;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 1. Canonical 301 redirect: www -> apex production domain (preserves path & query)
    if (host === WWW_HOST) {
      url.hostname = PRODUCTION_HOST;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // 2. Enforce strict noindex on staging / non-production hosts (e.g., growth-town.valior.in)
    if (host !== PRODUCTION_HOST) {
      if (url.pathname === '/robots.txt') {
        return new Response('User-agent: *\nDisallow: /\n', {
          status: 200,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'X-Robots-Tag': 'noindex, nofollow, noarchive',
            'Cache-Control': 'public, max-age=300',
          },
        });
      }

      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    // 3. Protect / Block private administrative or API probes cleanly
    if (
      url.pathname.startsWith('/admin') ||
      url.pathname.startsWith('/wp-admin') ||
      url.pathname.startsWith('/api/')
    ) {
      return new Response('Not Found', {
        status: 404,
        headers: { 'X-Robots-Tag': 'noindex, nofollow' },
      });
    }

    // 4. Known canonical homepage & static assets -> serve with indexing enabled
    const isKnownRoute =
      url.pathname === '/' ||
      url.pathname === '/index.html' ||
      url.pathname === '/robots.txt' ||
      url.pathname === '/sitemap.xml' ||
      url.pathname === '/llms.txt' ||
      url.pathname === '/Growth-Town-Brochure.pdf' ||
      url.pathname === '/growth-town-logo.png' ||
      url.pathname === '/whatsapp.svg' ||
      url.pathname.startsWith('/assets/');

    if (!isKnownRoute) {
      return new Response(NOT_FOUND_HTML, {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    headers.delete('X-Robots-Tag');
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
