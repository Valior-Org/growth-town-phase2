interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const PRODUCTION_HOST = 'growthtown.co.in';
const WWW_HOST = 'www.growthtown.co.in';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 1. Canonical 301 redirect: www -> apex production domain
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

    // 3. Block common private/admin probes on production cleanly
    if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/wp-admin')) {
      return new Response('Not Found', {
        status: 404,
        headers: { 'X-Robots-Tag': 'noindex, nofollow' },
      });
    }

    // 4. Apex production domain: serve assets with indexing fully enabled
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
