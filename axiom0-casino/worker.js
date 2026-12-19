/**
 * Blueback Gaming Casino Worker wrapper.
 *
 * Howard field report (2026-12-18): "No changes" on iPhone despite
 * verified live bytes. HTML therefore ships no-store/no-cache so a
 * normal refresh always gets the current build; versioned assets
 * (?v=...) may cache hard because their URL changes every build.
 * Unversioned assets also revalidate so old references cannot pin
 * stale code. Email Routing is DNS-side and never touched here.
 */
const BUILD = '20261218-0741-voice1';

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const url = new URL(request.url);
    const headers = new Headers(response.headers);
    const isHtml = url.pathname === '/' || url.pathname.endsWith('.html') ||
      (headers.get('content-type') || '').includes('text/html');
    const versioned = url.searchParams.has('v');

    headers.set('X-Blueback-Build', BUILD);
    if (isHtml) {
      headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      headers.set('Pragma', 'no-cache');
      headers.set('Expires', '0');
      headers.delete('ETag');
    } else if (versioned) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      headers.set('Cache-Control', 'no-cache, must-revalidate, max-age=0');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
