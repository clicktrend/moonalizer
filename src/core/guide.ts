import { LaypersonGuide, SightingAnalysis, WeatherForecast } from './types';

const COMPASS_DE = [
  'N',
  'NNO',
  'NO',
  'ONO',
  'O',
  'OSO',
  'SO',
  'SSO',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

export function azimuthToCompassDe(azDeg: number): string {
  const norm = ((azDeg % 360) + 360) % 360;
  const idx = Math.round(norm / 22.5) % 16;
  return COMPASS_DE[idx];
}

/**
 * Formats an angular measure in degrees as an intuitive outstretched-arm fist/finger rule:
 * - 1 finger width ≈ 1.5°
 * - 3 fingers ≈ 5°
 * - 1 clenched fist ≈ 10°
 * - 1 outstretched hand span ≈ 20°
 */
function degreesToHandRuleDe(deg: number): string {
  const abs = Math.abs(deg);
  if (abs < 1.2) return 'knapp 1 Fingerbreite';
  if (abs < 2.5) return 'ca. 1–2 Fingerbreiten';
  if (abs < 4.2) return 'ca. 2–3 Fingerbreiten';
  if (abs < 6.5) return 'etwa eine halbe Faustbreite';
  if (abs < 8.5) return 'knapp eine Faustbreite';
  if (abs < 12.0) return 'ca. 1 Faustbreite';
  if (abs < 16.5) return 'ca. 1,5 Faustbreiten';
  if (abs < 22.5) return 'etwa eine Handspanne';
  return `ca. ${Math.round(abs / 10)} Faustbreiten`;
}

/**
 * Formats UTC date into approximate local solar/civil time at observer longitude,
 * or browser local time if timezoneOffsetMinutes is omitted.
 */
export function formatLocalTime(date: Date, lonDeg: number): string {
  // Approximate standard timezone offset by 15° longitude bands
  const tzHours = Math.round(lonDeg / 15);
  const shifted = new Date(date.getTime() + tzHours * 3600 * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const sign = tzHours >= 0 ? '+' : '';
  return `${hh}:${mm} (UTC${sign}${tzHours})`;
}

/**
 * Generates an actionable, jargon-free field sighting guide for laypersons and moon sighters.
 */
export function buildLaypersonGuide(
  analysis: SightingAnalysis,
  weather: WeatherForecast | null,
): LaypersonGuide {
  const { ephemeris, evaluation, nearbyPlanets } = analysis;
  const lon = ephemeris.observer.lon;
  const astro = evaluation.astroProbability;
  const sky = weather ? weather.skyTransparencyScore : 1;
  const combinedProbabilityPct = Math.round(astro * sky * 100);

  // Impossible cases first
  if (evaluation.zone === 'before-conjunction') {
    return {
      combinedProbabilityPct: 0,
      verdictDe: 'Noch vor dem astronomischen Neumond — keine Mondsichel vorhanden.',
      timeWindowDe: null,
      directionDe: null,
      handRuleDe: null,
      planetAnchorDe: null,
      equipmentTipDe: 'Auf den nächsten Abend wechseln.',
      stepsDe: [
        'Zum lokalen Sonnenuntergang hat die Konjunktion noch nicht stattgefunden.',
        'Wähle oben das nächste Datum, um den ersten realistischen Sichtungsabend zu prüfen.',
      ],
    };
  }

  if (evaluation.zone === 'moonset-before-sunset' || !ephemeris.atBestTime || !ephemeris.sunsetOrSunrise) {
    return {
      combinedProbabilityPct: 0,
      verdictDe:
        ephemeris.crescentType === 'evening'
          ? 'Der Mond geht bereits vor der Sonne unter — keine Sichtung möglich.'
          : 'Der Mond geht erst nach der Sonne auf — keine Sichtung möglich.',
      timeWindowDe: null,
      directionDe: null,
      handRuleDe: null,
      planetAnchorDe: null,
      equipmentTipDe: 'Auf den Folgetag wechseln.',
      stepsDe: [
        ephemeris.crescentType === 'evening'
          ? 'Zum Sonnenuntergang steht der Mond bereits unter dem Horizont.'
          : 'Vor Sonnenaufgang ist der Mond noch nicht aufgegangen.',
      ],
    };
  }

  const geom = ephemeris.atBestTime;
  const sunset = ephemeris.sunsetOrSunrise;
  const best = ephemeris.bestTime ?? sunset;
  const lag = ephemeris.lagMinutes ?? 0;

  // Practical sighting window: around Best Time until moon drops below ~1.5°
  const windowStart = new Date(sunset.getTime() + Math.min(8, lag * 0.22) * 60000);
  const windowEnd = new Date(sunset.getTime() + Math.max(lag * 0.85, Math.min(lag, 12)) * 60000);
  const timeWindowDe = `${formatLocalTime(windowStart, lon).slice(0, 5)} – ${formatLocalTime(windowEnd, lon)} · Peak ${formatLocalTime(best, lon).slice(0, 5)}`;

  const compass = azimuthToCompassDe(geom.moon.azimuth);
  const directionDe = `${compass} (${Math.round(geom.moon.azimuth)}°) · Höhe ${geom.moon.apparentAltitude.toFixed(1)}°`;

  const sideDe =
    Math.abs(geom.dazSigned) < 1.5
      ? 'fast senkrecht über dem Sonnenuntergangspunkt'
      : geom.dazSigned > 0
        ? `${degreesToHandRuleDe(geom.dazSigned)} (${Math.abs(geom.dazSigned).toFixed(1)}°) rechts vom Sonnenuntergang`
        : `${degreesToHandRuleDe(geom.dazSigned)} (${Math.abs(geom.dazSigned).toFixed(1)}°) links vom Sonnenuntergang`;

  const handRuleDe = `Ausgestreckten Arm an den Horizont halten: ${degreesToHandRuleDe(geom.moon.apparentAltitude)} über dem Horizont und ${sideDe}.`;

  // Nearest bright planet (magnitude < 1.5 and within 25°)
  const brightAnchor = nearbyPlanets.find((p) => p.magnitude < 1.8 && p.separationDeg <= 28);
  let planetAnchorDe: string | null = null;
  if (brightAnchor) {
    const horiz =
      Math.abs(brightAnchor.dAzFromMoon) < 1.5
        ? 'direkt'
        : brightAnchor.dAzFromMoon > 0
          ? 'links von'
          : 'rechts von';
    const vert =
      Math.abs(brightAnchor.dAltFromMoon) < 1.5
        ? 'auf gleicher Höhe wie'
        : brightAnchor.dAltFromMoon > 0
          ? 'unterhalb von'
          : 'oberhalb von';
    planetAnchorDe = `Orientierungshilfe: Die Sichel steht ca. ${brightAnchor.separationDeg.toFixed(1)}° ${vert} / ${horiz} ${brightAnchor.nameDe} (mag ${brightAnchor.magnitude.toFixed(1)}).`;
  }

  let verdictDe: string;
  if (astro < 0.05) {
    verdictDe = 'Astronomisch zu schwach — Sichel geht im Dämmerungslicht unter.';
  } else if (weather && sky < 0.25) {
    verdictDe = `Astronomisch ${evaluation.shortLabelDe}, aber der Horizont ist laut Wetterdaten stark bewölkt.`;
  } else if (combinedProbabilityPct >= 70) {
    verdictDe = 'Hohe Sichtungs-Chance — gute Bedingungen am Westhorizont.';
  } else if (combinedProbabilityPct >= 35) {
    verdictDe = 'Mittlere Chance — freier Horizont und Geduld in der Dämmerung nötig.';
  } else {
    verdictDe = 'Geringe Chance — nur bei sehr klarer Luft oder mit Fernglas realistisch.';
  }

  let equipmentTipDe: string;
  if (evaluation.zone === 'A') {
    equipmentTipDe = 'Bloßes Auge genügt bei freiem Horizont (Fernglas hilft zum frühen Auffinden).';
  } else if (evaluation.zone === 'B') {
    equipmentTipDe = 'Mit bloßem Auge anspruchsvoll — 8×42 oder 10×50 Fernglas sehr empfohlen.';
  } else if (evaluation.zone === 'C' || evaluation.zone === 'D') {
    equipmentTipDe = 'Nur mit Fernglas (10×50) oder kleinem Teleskop auf Stativ sinnvoll.';
  } else {
    equipmentTipDe = 'Auch mit Teleskop kaum trennbar vom hellen Dämmerungshimmel.';
  }

  const stepsDe = [
    `15 Minuten vor Sonnenuntergang (${formatLocalTime(new Date(sunset.getTime() - 15 * 60000), lon).slice(0, 5)}) erhöhten Platz mit freiem Blick nach ${compass} wählen.`,
    'Sonnenuntergangspunkt am Horizont an einem Baum, Gebäude oder Hügel merken (oder vorab über die Sonne kalibrieren).',
    `Ab ${formatLocalTime(windowStart, lon).slice(0, 5)} systematisch ${degreesToHandRuleDe(geom.moon.apparentAltitude)} über dem Horizont absuchen — die Sichel taucht oft erst auf, wenn der Himmel abdunkelt.`,
  ];

  return {
    combinedProbabilityPct,
    verdictDe,
    timeWindowDe,
    directionDe,
    handRuleDe,
    planetAnchorDe,
    equipmentTipDe,
    stepsDe,
  };
}
