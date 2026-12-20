import { distanceKmBetween, LiveCameraStation, LiveStationRegion } from './liveCameras';

const WINDY_API_BASE = 'https://api.windy.com/webcams/api/v3/webcams';

const MENA_COUNTRY_CODES = new Set([
  'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'YE', 'JO', 'LB', 'SY', 'IQ',
  'EG', 'LY', 'TN', 'DZ', 'MA', 'MR', 'SD', 'PS', 'IL', 'TR', 'IR', 'PK', 'AF',
]);

interface WindyWebcamPayload {
  webcamId: number;
  title: string;
  status: string;
  lastUpdatedOn?: string;
  categories?: { id: string; name: string }[];
  images?: {
    current?: {
      preview?: string;
      thumbnail?: string;
    };
  };
  location?: {
    city?: string;
    region?: string;
    country?: string;
    country_code?: string;
    continent_code?: string;
    latitude?: number;
    longitude?: number;
  };
  player?: {
    live?: string;
    day?: string;
  };
  urls?: {
    detail?: string;
  };
}

function mapRegion(countryCode: string, continentCode: string): LiveStationRegion {
  if (MENA_COUNTRY_CODES.has(countryCode.toUpperCase())) return 'mena';
  switch (continentCode.toUpperCase()) {
    case 'EU':
      return 'europe';
    case 'AF':
      return 'africa';
    case 'AS':
    case 'OC':
      return 'asia-pacific';
    case 'NA':
    case 'SA':
      return 'americas';
    default:
      return 'europe';
  }
}

/**
 * Extracts approximate camera azimuth when Windy titles include compass arrows like "› West" or "› South-west".
 */
export function parseWindyFacingAzimuth(title: string): number | undefined {
  const lower = title.toLowerCase();
  if (lower.includes('south-west') || lower.includes('southwest')) return 225;
  if (lower.includes('north-west') || lower.includes('northwest')) return 315;
  if (lower.includes('south-east') || lower.includes('southeast')) return 135;
  if (lower.includes('north-east') || lower.includes('northeast')) return 45;
  if (/\bwest\b/.test(lower)) return 270;
  if (/\beast\b/.test(lower)) return 90;
  if (/\bsouth\b/.test(lower)) return 180;
  if (/\bnorth\b/.test(lower)) return 0;
  return undefined;
}

export function getWindyApiKey(): string | null {
  const envKey = (import.meta.env.VITE_WINDY_API_KEY as string | undefined)?.trim();
  if (envKey) return envKey;
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem('moonalizer_windy_key')?.trim();
      if (saved) return saved;
    } catch {
      // Ignore storage access errors
    }
  }
  return null;
}

function mapWindyPayload(
  raw: WindyWebcamPayload[],
  origin?: { lat: number; lon: number },
  maxRadiusKm?: number,
): LiveCameraStation[] {
  const stations: LiveCameraStation[] = [];

  for (const w of raw) {
    if (w.status !== 'active') continue;
    const wLat = w.location?.latitude;
    const wLon = w.location?.longitude;
    if (typeof wLat !== 'number' || typeof wLon !== 'number') continue;

    const previewImg = w.images?.current?.preview ?? w.images?.current?.thumbnail;
    // Windy's /embed/player/{id}/live renders a teaser whose Play button opens /webcams/stream/{id} in a new tab.
    // Embedding /webcams/stream/{id} directly loads the live stream inline inside our Live Panel.
    const embedPlayerUrl = w.player?.live
      ? `https://webcams.windy.com/webcams/stream/${w.webcamId}`
      : w.player?.day;
    if (!previewImg && !embedPlayerUrl) continue;

    const cc = w.location?.country_code ?? '';
    const cont = w.location?.continent_code ?? '';
    const city = w.location?.city ?? '';
    const country = w.location?.country ?? '';
    const cleanTitle = (w.title || city || `Webcam #${w.webcamId}`).trim();
    const exactDistKm = origin
      ? distanceKmBetween(origin.lat, origin.lon, wLat, wLon)
      : undefined;
    if (
      exactDistKm !== undefined &&
      maxRadiusKm !== undefined &&
      exactDistKm > maxRadiusKm
    ) {
      continue;
    }
    const distKm =
      exactDistKm !== undefined ? Math.round(exactDistKm * 10) / 10 : undefined;
    const distPrefix =
      distKm !== undefined ? (distKm < 1 ? '<1 km · ' : `${Math.round(distKm)} km · `) : '';
    const subtitleBase = [city, country].filter(Boolean).join(', ') || 'Windy Live';
    const subtitle = `${distPrefix}${subtitleBase}`;

    stations.push({
      id: `windy-${w.webcamId}`,
      lat: Number(wLat.toFixed(5)),
      lon: Number(wLon.toFixed(5)),
      elevationMeters: 0,
      countryCode: cc,
      region: mapRegion(cc, cont),
      feedKind: 'windy-webcam',
      distanceKm: distKm,
      imageUrl: previewImg,
      embedPlayerUrl,
      hasLivePlayer: Boolean(w.player?.live),
      lastUpdatedIso: w.lastUpdatedOn,
      facingAzimuthDeg: parseWindyFacingAzimuth(cleanTitle),
      refreshIntervalSec: 300,
      provider: 'Windy.com',
      sourceUrl: w.urls?.detail ?? `https://www.windy.com/webcams/${w.webcamId}`,
      names: {
        en: cleanTitle,
        de: cleanTitle,
      },
      subtitles: {
        en: subtitle,
        de: subtitle,
      },
    });
  }

  if (origin) {
    stations.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }
  return stations;
}

/**
 * Fetches active public webcams around `(lat, lon)` sorted by distance.
 * - In production (Cloudflare Pages): calls same-origin `/api/webcams` so `WINDY_API_KEY` stays server-side.
 * - In local Vite dev (`npm run dev`): uses `VITE_WINDY_API_KEY` from `.env.local` directly when configured.
 */
export async function fetchNearbyWindyWebcams(
  lat: number,
  lon: number,
  radiusKm = 50,
  limit = 25,
  signal?: AbortSignal,
): Promise<LiveCameraStation[]> {
  const cappedRadius = Math.min(50, Math.max(1, Math.round(radiusKm)));
  const cappedLimit = Math.min(50, Math.max(1, Math.round(limit)));
  const localKey = getWindyApiKey();

  // Local Vite dev with .env.local key -> direct Windy request
  if (import.meta.env.DEV && localKey) {
    const url =
      `${WINDY_API_BASE}?nearby=${lat.toFixed(4)},${lon.toFixed(4)},${cappedRadius}` +
      `&limit=${cappedLimit}&include=location,images,player,urls,categories`;

    const res = await fetch(url, {
      headers: { 'x-windy-api-key': localKey },
      signal,
    });

    if (!res.ok) {
      throw new Error(`Windy API HTTP ${res.status}`);
    }

    const json = (await res.json()) as { webcams?: WindyWebcamPayload[] };
    return mapWindyPayload(json.webcams ?? [], { lat, lon }, cappedRadius);
  }

  // Production (Cloudflare Pages Function `/api/webcams`)
  const proxyUrl =
    `/api/webcams?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}` +
    `&radius=${cappedRadius}&limit=${cappedLimit}`;

  const proxyRes = await fetch(proxyUrl, { signal });
  if (proxyRes.ok) {
    const contentType = proxyRes.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const json = (await proxyRes.json()) as { webcams?: WindyWebcamPayload[] };
      return mapWindyPayload(json.webcams ?? [], { lat, lon }, cappedRadius);
    }
  }

  // Fallback if running `vite preview` locally with a client key
  if (localKey) {
    const url =
      `${WINDY_API_BASE}?nearby=${lat.toFixed(4)},${lon.toFixed(4)},${cappedRadius}` +
      `&limit=${cappedLimit}&include=location,images,player,urls,categories`;
    const res = await fetch(url, {
      headers: { 'x-windy-api-key': localKey },
      signal,
    });
    if (res.ok) {
      const json = (await res.json()) as { webcams?: WindyWebcamPayload[] };
      return mapWindyPayload(json.webcams ?? [], { lat, lon }, cappedRadius);
    }
  }

  return [];
}
