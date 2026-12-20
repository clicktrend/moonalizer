/**
 * Cloudflare Pages Function: GET /api/webcams?lat=..&lon=..&radius=50&limit=25
 *
 * Keeps WINDY_API_KEY strictly server-side (Cloudflare Pages Environment Secret)
 * and caches nearby webcam lookups for 5 minutes at Cloudflare's edge.
 */

interface Env {
  WINDY_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const WINDY_API_BASE = 'https://api.windy.com/webcams/api/v3/webcams';

function jsonResponse(body: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export const onRequestGet = async (context: PagesContext): Promise<Response> => {
  const apiKey = context.env.WINDY_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse({ webcams: [], configured: false }, 200, 'public, max-age=60');
  }

  const url = new URL(context.request.url);
  const lat = Number(url.searchParams.get('lat'));
  const lon = Number(url.searchParams.get('lon'));
  const rawRadius = Number(url.searchParams.get('radius') ?? '50');
  const rawLimit = Number(url.searchParams.get('limit') ?? '25');

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return jsonResponse({ error: 'Invalid lat/lon coordinates' }, 400);
  }

  const radius = Math.max(1, Math.min(50, Math.round(Number.isFinite(rawRadius) ? rawRadius : 50)));
  const limit = Math.max(1, Math.min(50, Math.round(Number.isFinite(rawLimit) ? rawLimit : 25)));

  // Round coordinates to ~1.1 km grid so nearby visitors share the same edge cache entry
  const upstreamUrl =
    `${WINDY_API_BASE}?nearby=${lat.toFixed(2)},${lon.toFixed(2)},${radius}` +
    `&limit=${limit}&include=location,images,player,urls,categories`;

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        'x-windy-api-key': apiKey,
        Accept: 'application/json',
      },
      // Cloudflare Edge caching (5 min — safely within Windy free-tier 10–15 min preview image TTL)
      cf: {
        cacheTtl: 300,
        cacheEverything: true,
      },
    } as RequestInit);

    if (!upstream.ok) {
      return jsonResponse({ webcams: [], error: `Windy HTTP ${upstream.status}` }, 502);
    }

    const payload = await upstream.json();
    return jsonResponse(payload, 200, 'public, max-age=180, s-maxage=300');
  } catch {
    return jsonResponse({ webcams: [], error: 'Upstream fetch failed' }, 502);
  }
};
