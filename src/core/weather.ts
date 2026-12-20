import { ObserverLocation, WeatherForecast } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes a realistic 0..1 horizon sky transparency score specifically tailored for crescent sighting.
 * Low clouds block the western horizon far more severely than thin high cirrus;
 * haze (low visibility / high aerosol optical depth) strongly degrades low-altitude crescent contrast.
 */
export function computeSkyTransparency(params: {
  cloudLow: number | null;
  cloudMid: number | null;
  cloudHigh: number | null;
  cloudTotal: number | null;
  visibilityMeters: number | null;
  aod: number | null;
}): { score: number; summaryDe: string } {
  // Effective horizon cloud obstruction (0..100%)
  let effectiveCloudPct: number;
  if (params.cloudLow !== null || params.cloudMid !== null || params.cloudHigh !== null) {
    const low = params.cloudLow ?? 0;
    const mid = params.cloudMid ?? 0;
    const high = params.cloudHigh ?? 0;
    // Low clouds at the horizon are the #1 killer of crescent sightings
    effectiveCloudPct = clamp(low * 0.85 + mid * 0.45 + high * 0.18, 0, 100);
    if (params.cloudTotal !== null && params.cloudTotal > 90 && effectiveCloudPct < 60) {
      effectiveCloudPct = Math.max(effectiveCloudPct, params.cloudTotal * 0.72);
    }
  } else {
    effectiveCloudPct = params.cloudTotal ?? 50;
  }

  let score = 1 - effectiveCloudPct / 100;

  // Visibility penalty (< 15 km indicates mist/haze near the horizon)
  if (params.visibilityMeters !== null) {
    const visKm = params.visibilityMeters / 1000;
    if (visKm < 20) {
      const visFactor = clamp(visKm / 20, 0.15, 1);
      score *= 0.45 + 0.55 * visFactor;
    }
  }

  // Aerosol Optical Depth penalty (AOD > 0.35 indicates dust/Saharan haze)
  if (params.aod !== null && params.aod > 0.25) {
    const aodPenalty = clamp(1 - (params.aod - 0.25) * 0.65, 0.25, 1);
    score *= aodPenalty;
  }

  score = clamp(score, 0.02, 0.99);

  let summaryDe: string;
  if (score >= 0.8) {
    summaryDe = 'Sehr klarer Westhorizont, hervorragende Sichtbedingungen';
  } else if (score >= 0.6) {
    summaryDe = 'Überwiegend klar, leichte Schleierwolken oder Dunst möglich';
  } else if (score >= 0.35) {
    summaryDe = 'Wechselhaft bewölkt — auf Wolkenlücken am Horizont hoffen';
  } else if (score >= 0.15) {
    summaryDe = 'Stark bewölkt oder diesig am Horizont — schwierige Bedingungen';
  } else {
    summaryDe = 'Geschlossene Wolkendecke am Horizont — Sichtung kaum möglich';
  }

  return { score, summaryDe };
}

/**
 * Computes effective sky visibility (0..1) for a specific Moon altitude & illumination phase.
 *
 * A thin 1% crescent at +3° altitude looks through ~14 airmasses of horizon mist & low stratus,
 * whereas a bright 75% gibbous/full Moon at +55° altitude shines through ~1.2 airmasses and easily
 * pierces ground haze, thin cirrus, and light partial clouds — only dense low/mid overcast blocks it.
 */
export function computeEffectiveSkyVisibility(
  weather: WeatherForecast | null,
  moonAltitudeDeg: number,
  illuminationFraction: number,
): number {
  if (!weather) return 1;

  const altRelief = clamp((moonAltitudeDeg - 8) / 28, 0, 1);
  const brightFactor = clamp((illuminationFraction - 0.08) / 0.42, 0, 1);

  // For young crescents hugging the horizon, preserve the strict horizon-calibrated score verbatim
  if (altRelief <= 0.01 && brightFactor <= 0.01) {
    return weather.skyTransparencyScore;
  }

  const low = weather.cloudCoverLowPct;
  const mid = weather.cloudCoverMidPct;
  const high = weather.cloudCoverHighPct;
  const total = weather.cloudCoverTotalPct;

  let effectiveCloudPct: number;
  if (low !== null || mid !== null || high !== null) {
    const lowW = 0.85 - brightFactor * 0.16 - altRelief * 0.08; // 0.85 -> 0.61
    const midW = 0.45 - brightFactor * 0.14 - altRelief * 0.05; // 0.45 -> 0.26
    const highW = 0.18 - brightFactor * 0.10 - altRelief * 0.04; // 0.18 -> 0.04
    effectiveCloudPct = clamp(
      (low ?? 0) * lowW + (mid ?? 0) * midW + (high ?? 0) * highW,
      0,
      100,
    );
    // Solid opaque overcast still blocks even a bright high Moon
    if (total !== null && total > 90 && (low ?? 0) >= 75) {
      effectiveCloudPct = Math.max(effectiveCloudPct, total * (0.78 - brightFactor * 0.08));
    }
  } else {
    const totalScale = 1 - brightFactor * altRelief * 0.35;
    effectiveCloudPct = clamp((total ?? 50) * totalScale, 0, 100);
  }

  let score = 1 - effectiveCloudPct / 100;

  // Ground mist (visibility) & boundary-layer aerosol haze mainly obscure low-altitude horizon paths
  const horizonPathWeight = 1 - altRelief * 0.9;
  if (weather.visibilityMeters !== null && horizonPathWeight > 0.05) {
    const visKm = weather.visibilityMeters / 1000;
    if (visKm < 20) {
      const visFactor = clamp(visKm / 20, 0.15, 1);
      const rawMult = 0.45 + 0.55 * visFactor;
      score *= 1 - (1 - rawMult) * horizonPathWeight;
    }
  }

  if (
    weather.aerosolOpticalDepth !== null &&
    weather.aerosolOpticalDepth > 0.25 &&
    horizonPathWeight > 0.05
  ) {
    const rawMult = clamp(1 - (weather.aerosolOpticalDepth - 0.25) * 0.65, 0.25, 1);
    score *= 1 - (1 - rawMult) * horizonPathWeight;
  }

  // Bright gibbous/full Moon high overhead remains easily spotted through thin veil & cloud gaps
  if (brightFactor > 0 && altRelief > 0 && (low ?? 0) < 80) {
    const gapBoost = brightFactor * altRelief * (1 - (low ?? 0) / 100) * 0.22;
    score += gapBoost;
  }

  return clamp(Math.max(score, weather.skyTransparencyScore), 0.02, 0.99);
}

function findClosestHourIndex(times: string[], targetUtc: Date): number {
  const targetMs = targetUtc.getTime();
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    // Open-Meteo returns ISO timestamps without 'Z' when timezone=UTC
    const iso = times[i].endsWith('Z') ? times[i] : `${times[i]}Z`;
    const diff = Math.abs(new Date(iso).getTime() - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Fetches weather conditions for the exact sunset/best-time hour from Open-Meteo:
 * - Within [-2 days, +15 days] of today: Live Forecast + Air Quality (AOD)
 * - In the past (back to 1940): ERA5 Historical Reanalysis Archive
 * - Further than 15 days in the future: 10-year ERA5 Climatology for that exact calendar date & hour!
 */
export async function fetchWeatherForSighting(
  location: ObserverLocation,
  targetTimeUtc: Date,
  signal?: AbortSignal,
): Promise<WeatherForecast> {
  const now = new Date();
  const diffDays = (targetTimeUtc.getTime() - now.getTime()) / 86400000;
  const dateStr = targetTimeUtc.toISOString().slice(0, 10);

  // Case 1: Short-range forecast (-2..+15 days from now)
  if (diffDays >= -2 && diffDays <= 15) {
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.lat.toFixed(4)}` +
      `&longitude=${location.lon.toFixed(4)}` +
      `&hourly=temperature_2m,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,relative_humidity_2m` +
      `&timezone=UTC&start_date=${dateStr}&end_date=${dateStr}`;

    const aqUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.lat.toFixed(4)}` +
      `&longitude=${location.lon.toFixed(4)}` +
      `&hourly=aerosol_optical_depth&timezone=UTC&start_date=${dateStr}&end_date=${dateStr}`;

    const [fRes, aqRes] = await Promise.all([
      fetch(forecastUrl, { signal }),
      fetch(aqUrl, { signal }).catch(() => null),
    ]);

    if (!fRes.ok) {
      throw new Error(`Open-Meteo Forecast HTTP ${fRes.status}`);
    }
    const fData = await fRes.json();
    const times: string[] = fData.hourly?.time ?? [];
    const idx = findClosestHourIndex(times, targetTimeUtc);

    let aod: number | null = null;
    if (aqRes && aqRes.ok) {
      const aqData = await aqRes.json();
      const aqTimes: string[] = aqData.hourly?.time ?? [];
      if (aqTimes.length) {
        const aqIdx = findClosestHourIndex(aqTimes, targetTimeUtc);
        const val = aqData.hourly?.aerosol_optical_depth?.[aqIdx];
        aod = typeof val === 'number' ? val : null;
      }
    }

    const cloudLow = fData.hourly?.cloud_cover_low?.[idx] ?? null;
    const cloudMid = fData.hourly?.cloud_cover_mid?.[idx] ?? null;
    const cloudHigh = fData.hourly?.cloud_cover_high?.[idx] ?? null;
    const cloudTotal = fData.hourly?.cloud_cover?.[idx] ?? null;
    const visibilityMeters = fData.hourly?.visibility?.[idx] ?? null;

    const { score, summaryDe } = computeSkyTransparency({
      cloudLow,
      cloudMid,
      cloudHigh,
      cloudTotal,
      visibilityMeters,
      aod,
    });

    return {
      source: 'open-meteo-forecast',
      timeIso: times[idx] ? `${times[idx]}Z` : targetTimeUtc.toISOString(),
      elevationMeters: typeof fData.elevation === 'number' ? fData.elevation : 0,
      temperatureC: fData.hourly?.temperature_2m?.[idx] ?? null,
      pressureHpa: fData.hourly?.surface_pressure?.[idx] ?? null,
      cloudCoverTotalPct: cloudTotal,
      cloudCoverLowPct: cloudLow,
      cloudCoverMidPct: cloudMid,
      cloudCoverHighPct: cloudHigh,
      visibilityMeters,
      relativeHumidityPct: fData.hourly?.relative_humidity_2m?.[idx] ?? null,
      aerosolOpticalDepth: aod,
      skyTransparencyScore: score,
      summaryDe,
    };
  }

  // Case 2: Historical Archive (1940 .. 2 days ago)
  if (diffDays < -2 && targetTimeUtc.getUTCFullYear() >= 1940) {
    const archiveUrl =
      `https://archive-api.open-meteo.com/v1/archive?latitude=${location.lat.toFixed(4)}` +
      `&longitude=${location.lon.toFixed(4)}` +
      `&hourly=temperature_2m,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,relative_humidity_2m` +
      `&timezone=UTC&start_date=${dateStr}&end_date=${dateStr}`;

    const res = await fetch(archiveUrl, { signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo Archive HTTP ${res.status}`);
    }
    const data = await res.json();
    const times: string[] = data.hourly?.time ?? [];
    const idx = findClosestHourIndex(times, targetTimeUtc);

    const cloudLow = data.hourly?.cloud_cover_low?.[idx] ?? null;
    const cloudMid = data.hourly?.cloud_cover_mid?.[idx] ?? null;
    const cloudHigh = data.hourly?.cloud_cover_high?.[idx] ?? null;
    const cloudTotal = data.hourly?.cloud_cover?.[idx] ?? null;

    const { score, summaryDe } = computeSkyTransparency({
      cloudLow,
      cloudMid,
      cloudHigh,
      cloudTotal,
      visibilityMeters: null,
      aod: null,
    });

    return {
      source: 'open-meteo-archive',
      timeIso: times[idx] ? `${times[idx]}Z` : targetTimeUtc.toISOString(),
      elevationMeters: typeof data.elevation === 'number' ? data.elevation : 0,
      temperatureC: data.hourly?.temperature_2m?.[idx] ?? null,
      pressureHpa: data.hourly?.surface_pressure?.[idx] ?? null,
      cloudCoverTotalPct: cloudTotal,
      cloudCoverLowPct: cloudLow,
      cloudCoverMidPct: cloudMid,
      cloudCoverHighPct: cloudHigh,
      visibilityMeters: null,
      relativeHumidityPct: data.hourly?.relative_humidity_2m?.[idx] ?? null,
      aerosolOpticalDepth: null,
      skyTransparencyScore: score,
      summaryDe: `Historische Reanalyse (ERA5): ${summaryDe}`,
    };
  }

  // Case 3: Long-range future (> 15 days) — sample past 8 years on the exact same calendar day (ERA5 climatology)
  const monthDay = dateStr.slice(5); // MM-DD
  const safeMonthDay = monthDay === '02-29' ? '02-28' : monthDay;
  const currentYear = now.getUTCFullYear();
  const sampleYears: number[] = [];
  for (let y = currentYear - 1; y >= currentYear - 8; y--) {
    sampleYears.push(y);
  }

  const targetHourUtc = targetTimeUtc.getUTCHours();
  const samples = await Promise.all(
    sampleYears.map(async (year) => {
      const d = `${year}-${safeMonthDay}`;
      const url =
        `https://archive-api.open-meteo.com/v1/archive?latitude=${location.lat.toFixed(4)}` +
        `&longitude=${location.lon.toFixed(4)}` +
        `&hourly=temperature_2m,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high` +
        `&timezone=UTC&start_date=${d}&end_date=${d}`;
      try {
        const res = await fetch(url, { signal });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    }),
  );

  const valid = samples.filter((s): s is Record<string, any> => s !== null && !!s.hourly?.time);
  if (!valid.length) {
    throw new Error('Klimatologiedaten derzeit nicht erreichbar');
  }

  let sumLow = 0;
  let sumMid = 0;
  let sumHigh = 0;
  let sumTotal = 0;
  let sumTemp = 0;
  let sumPress = 0;
  let count = 0;
  let elevation = 0;

  for (const s of valid) {
    const idx = Math.min(targetHourUtc, s.hourly.time.length - 1);
    if (typeof s.elevation === 'number') elevation = s.elevation;
    sumLow += s.hourly.cloud_cover_low?.[idx] ?? 0;
    sumMid += s.hourly.cloud_cover_mid?.[idx] ?? 0;
    sumHigh += s.hourly.cloud_cover_high?.[idx] ?? 0;
    sumTotal += s.hourly.cloud_cover?.[idx] ?? 0;
    sumTemp += s.hourly.temperature_2m?.[idx] ?? 10;
    sumPress += s.hourly.surface_pressure?.[idx] ?? 1010;
    count++;
  }

  const cloudLow = Math.round(sumLow / count);
  const cloudMid = Math.round(sumMid / count);
  const cloudHigh = Math.round(sumHigh / count);
  const cloudTotal = Math.round(sumTotal / count);
  const { score } = computeSkyTransparency({
    cloudLow,
    cloudMid,
    cloudHigh,
    cloudTotal,
    visibilityMeters: null,
    aod: null,
  });

  return {
    source: 'open-meteo-climatology',
    timeIso: targetTimeUtc.toISOString(),
    elevationMeters: elevation,
    temperatureC: Math.round((sumTemp / count) * 10) / 10,
    pressureHpa: Math.round(sumPress / count),
    cloudCoverTotalPct: cloudTotal,
    cloudCoverLowPct: cloudLow,
    cloudCoverMidPct: cloudMid,
    cloudCoverHighPct: cloudHigh,
    visibilityMeters: null,
    relativeHumidityPct: null,
    aerosolOpticalDepth: null,
    skyTransparencyScore: score,
    climatologySampleYears: count,
    summaryDe: `Klimatologie (${count}-Jahres-Schnitt für dieses Datum): Ø ${cloudTotal} % Bewölkung`,
  };
}
