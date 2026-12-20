import {
  CelestialGeometry,
  CriterionId,
  EphemerisSnapshot,
  LaypersonGuide,
  ObserverLocation,
  SightingAnalysis,
  WeatherForecast,
} from '../core/types';
import { evaluateAllCriteria, InstantCriteriaRow, InstantCriteriaSummary } from '../core/criteria';
import { formatLocalTime } from '../core/guide';
import { computeEffectiveSkyVisibility } from '../core/weather';
import { LocaleId, PresetCityKey, TranslationDict } from './types';

export interface PresetLocationItem extends ObserverLocation {
  presetKey: PresetCityKey;
}

export const PRESET_CITY_COORDS: readonly {
  presetKey: PresetCityKey;
  lat: number;
  lon: number;
  elevationMeters: number;
}[] = [
  { presetKey: 'mecca', lat: 21.4225, lon: 39.8262, elevationMeters: 290 },
  { presetKey: 'cologne', lat: 50.9375, lon: 6.9603, elevationMeters: 53 },
  { presetKey: 'istanbul', lat: 41.0082, lon: 28.9784, elevationMeters: 36 },
  { presetKey: 'capetown', lat: -33.9249, lon: 18.4241, elevationMeters: 25 },
  { presetKey: 'lima', lat: -12.0464, lon: -77.0428, elevationMeters: 154 },
] as const;

export function getPresetLocations(dict: TranslationDict): PresetLocationItem[] {
  return PRESET_CITY_COORDS.map((c) => ({
    ...c,
    name: dict.presets[c.presetKey],
  }));
}

export function matchPresetKey(loc: ObserverLocation): PresetCityKey | null {
  for (const p of PRESET_CITY_COORDS) {
    if (Math.abs(loc.lat - p.lat) < 0.01 && Math.abs(loc.lon - p.lon) < 0.01) {
      return p.presetKey;
    }
  }
  return null;
}

export function localizeLocationName(loc: ObserverLocation, dict: TranslationDict): string {
  const key = matchPresetKey(loc);
  if (key) return dict.presets[key];
  return loc.name ?? dict.search.selectedLocation;
}

export function localizeCompass(dict: TranslationDict, azDeg: number): string {
  const norm = ((azDeg % 360) + 360) % 360;
  const idx = Math.round(norm / 22.5) % 16;
  return dict.compass[idx];
}

export function formatShortDayMonth(dateStr: string, locale: LocaleId): string {
  const dd = dateStr.slice(8, 10);
  const mm = dateStr.slice(5, 7);
  if (locale === 'de' || locale === 'tr' || locale === 'bs') {
    return `${dd}.${mm}.`;
  }
  return `${dd}/${mm}`;
}

export function formatFullDate(dateStr: string, locale: LocaleId): string {
  const yyyy = dateStr.slice(0, 4);
  const mm = dateStr.slice(5, 7);
  const dd = dateStr.slice(8, 10);
  if (locale === 'de' || locale === 'tr' || locale === 'bs') {
    return `${dd}.${mm}.${yyyy}`;
  }
  return `${dd}/${mm}/${yyyy}`;
}

export function localizeWeatherQuality(dict: TranslationDict, score: number): string {
  if (score >= 0.78) return dict.inspector.weatherQualityClear;
  if (score >= 0.55) return dict.inspector.weatherQualityFair;
  if (score >= 0.3) return dict.inspector.weatherQualityMixed;
  return dict.inspector.weatherQualityDense;
}

export function localizeWeatherSummary(dict: TranslationDict, weather: WeatherForecast): string {
  if (weather.source === 'open-meteo-climatology') {
    return dict.weatherSummary.climatology(
      weather.climatologySampleYears ?? 8,
      weather.cloudCoverTotalPct ?? 0,
    );
  }
  const s = weather.skyTransparencyScore;
  const base =
    s >= 0.8
      ? dict.weatherSummary.clear
      : s >= 0.6
        ? dict.weatherSummary.mostlyClear
        : s >= 0.35
          ? dict.weatherSummary.partlyCloudy
          : s >= 0.15
            ? dict.weatherSummary.heavyClouds
            : dict.weatherSummary.overcast;
  if (weather.source === 'open-meteo-archive') {
    return `${dict.weatherSummary.era5Prefix}: ${base}`;
  }
  return base;
}

function degreesToHandRule(deg: number, dict: TranslationDict): string {
  const abs = Math.abs(deg);
  if (abs < 1.2) return dict.guide.handLessThanOneFinger;
  if (abs < 2.5) return dict.guide.handOneToTwoFingers;
  if (abs < 4.2) return dict.guide.handTwoToThreeFingers;
  if (abs < 6.5) return dict.guide.handHalfFist;
  if (abs < 8.5) return dict.guide.handAlmostFist;
  if (abs < 12.0) return dict.guide.handOneFist;
  if (abs < 16.5) return dict.guide.handOneHalfFists;
  if (abs < 22.5) return dict.guide.handSpan;
  return dict.guide.handManyFists(Math.round(abs / 10));
}

function computeLiveAstroProbability(
  liveGeom: CelestialGeometry,
  fallbackEvaluationProb: number,
): number {
  const moonAlt = liveGeom.moon.apparentAltitude;
  const sunAlt = liveGeom.sun.apparentAltitude;
  const illum = liveGeom.illuminationFraction;

  // Moon below the horizon right now -> impossible to see right now
  if (moonAlt <= -0.5) return 0;

  const altRamp = Math.max(0, Math.min(1, (moonAlt + 0.5) / 3.5));

  // Bright phase (quarter / gibbous / full Moon)
  if (illum >= 0.15) {
    if (sunAlt <= 0) {
      return Math.min(0.99, 0.99 * altRamp);
    }
    // Daytime bright Moon: realistically visible if bright, high, and far from Sun
    const phaseFactor = Math.max(0, Math.min(1, (illum - 0.12) / 0.55));
    const elongFactor = Math.max(0, Math.min(1, (liveGeom.arcl - 40) / 55));
    const dayAltFactor = Math.max(0, Math.min(1, (moonAlt - 3) / 18));
    const sunGlare = Math.max(0.35, Math.min(1, 1 - sunAlt / 90));
    return Math.min(0.95, phaseFactor * elongFactor * dayAltFactor * (0.65 + 0.35 * sunGlare));
  }

  // Thin young crescent in live mode: bright Sun above horizon washes it out
  if (sunAlt > 1.0) {
    return Math.min(fallbackEvaluationProb, 0.04);
  }
  return fallbackEvaluationProb * Math.max(0, Math.min(1, (moonAlt + 0.5) / 2.0));
}

export function buildLocalizedGuide(
  analysis: SightingAnalysis,
  weather: WeatherForecast | null,
  dict: TranslationDict,
  liveGeom?: CelestialGeometry | null,
): LaypersonGuide {
  const { ephemeris, evaluation, nearbyPlanets } = analysis;
  const lon = ephemeris.observer.lon;
  const isEvening = ephemeris.crescentType === 'evening';

  // In Live ("Jetzt") mode, evaluate against the real-time Moon geometry right now!
  if (liveGeom) {
    const astro = computeLiveAstroProbability(liveGeom, evaluation.astroProbability);
    const sky = computeEffectiveSkyVisibility(
      weather,
      liveGeom.moon.apparentAltitude,
      liveGeom.illuminationFraction,
    );
    const combinedProbabilityPct = Math.round(astro * sky * 100);
    const compass = localizeCompass(dict, liveGeom.moon.azimuth);
    const directionDe = `${compass} (${Math.round(liveGeom.moon.azimuth)}°) · ${dict.inspector.altitudeShort} ${liveGeom.moon.apparentAltitude.toFixed(1)}°`;
    const sunset = ephemeris.sunsetOrSunrise;
    const best = ephemeris.bestTime ?? sunset;
    const lag = ephemeris.lagMinutes ?? 0;
    const timeWindowDe =
      sunset && best
        ? `${formatLocalTime(new Date(sunset.getTime() + Math.min(8, lag * 0.22) * 60000), lon).slice(0, 5)} – ${formatLocalTime(new Date(sunset.getTime() + Math.max(lag * 0.85, Math.min(lag, 12)) * 60000), lon)} · ${dict.inspector.peakLabel} ${formatLocalTime(best, lon).slice(0, 5)}`
        : null;

    const altRule = degreesToHandRule(Math.max(0, liveGeom.moon.apparentAltitude), dict);
    const sideRule =
      Math.abs(liveGeom.dazSigned) < 1.5
        ? dict.guide.almostVertical
        : liveGeom.dazSigned > 0
          ? dict.guide.rightOfSunset(
              degreesToHandRule(liveGeom.dazSigned, dict),
              Math.abs(liveGeom.dazSigned).toFixed(1),
            )
          : dict.guide.leftOfSunset(
              degreesToHandRule(liveGeom.dazSigned, dict),
              Math.abs(liveGeom.dazSigned).toFixed(1),
            );
    const handRuleDe =
      liveGeom.moon.apparentAltitude > -0.5 ? dict.guide.handRuleFull(altRule, sideRule) : null;

    let verdictDe: string;
    if (liveGeom.moon.apparentAltitude <= -0.5) {
      verdictDe = dict.guide.moonBeforeSunVerdict(isEvening);
    } else if (astro < 0.05) {
      verdictDe = dict.guide.verdictAstroWeak;
    } else if (weather && sky < 0.25) {
      verdictDe = dict.guide.verdictCloudy(
        dict.criteria.zoneShort(evaluation.criterion, evaluation.zone),
      );
    } else if (combinedProbabilityPct >= 70) {
      verdictDe = dict.guide.verdictHigh;
    } else if (combinedProbabilityPct >= 35) {
      verdictDe = dict.guide.verdictMedium;
    } else {
      verdictDe = dict.guide.verdictLow;
    }

    const equipmentTipDe =
      liveGeom.illuminationFraction >= 0.15 && liveGeom.moon.apparentAltitude > 0
        ? dict.guide.equipA
        : evaluation.zone === 'A'
          ? dict.guide.equipA
          : evaluation.zone === 'B'
            ? dict.guide.equipB
            : evaluation.zone === 'C' || evaluation.zone === 'D'
              ? dict.guide.equipCD
              : dict.guide.equipNone;

    const stepsDe =
      sunset && liveGeom.moon.apparentAltitude > -0.5
        ? [
            dict.guide.step1(formatLocalTime(liveGeom.time, lon).slice(0, 5), compass),
            dict.guide.step2,
            dict.guide.step3(formatLocalTime(liveGeom.time, lon).slice(0, 5), altRule),
          ]
        : [dict.guide.moonBeforeSunStep(isEvening)];

    return {
      combinedProbabilityPct,
      verdictDe,
      timeWindowDe,
      directionDe,
      handRuleDe,
      planetAnchorDe: null,
      equipmentTipDe,
      stepsDe,
    };
  }

  const astro = evaluation.astroProbability;
  const activeGeom = ephemeris.atBestTime ?? ephemeris.atSunEvent;
  const sky = activeGeom
    ? computeEffectiveSkyVisibility(
        weather,
        activeGeom.moon.apparentAltitude,
        activeGeom.illuminationFraction,
      )
    : weather
      ? weather.skyTransparencyScore
      : 1;
  const combinedProbabilityPct = Math.round(astro * sky * 100);

  if (evaluation.zone === 'before-conjunction') {
    return {
      combinedProbabilityPct: 0,
      verdictDe: dict.guide.beforeConjVerdict,
      timeWindowDe: null,
      directionDe: null,
      handRuleDe: null,
      planetAnchorDe: null,
      equipmentTipDe: dict.guide.beforeConjEquip,
      stepsDe: [...dict.guide.beforeConjSteps],
    };
  }

  if (
    evaluation.zone === 'moonset-before-sunset' ||
    !ephemeris.atBestTime ||
    !ephemeris.sunsetOrSunrise
  ) {
    return {
      combinedProbabilityPct: 0,
      verdictDe: dict.guide.moonBeforeSunVerdict(isEvening),
      timeWindowDe: null,
      directionDe: null,
      handRuleDe: null,
      planetAnchorDe: null,
      equipmentTipDe: dict.guide.moonBeforeSunEquip,
      stepsDe: [dict.guide.moonBeforeSunStep(isEvening)],
    };
  }

  const geom = ephemeris.atBestTime;
  const sunset = ephemeris.sunsetOrSunrise;
  const best = ephemeris.bestTime ?? sunset;
  const lag = ephemeris.lagMinutes ?? 0;

  const windowStart = new Date(sunset.getTime() + Math.min(8, lag * 0.22) * 60000);
  const windowEnd = new Date(sunset.getTime() + Math.max(lag * 0.85, Math.min(lag, 12)) * 60000);
  const timeWindowDe = `${formatLocalTime(windowStart, lon).slice(0, 5)} – ${formatLocalTime(windowEnd, lon)} · ${dict.inspector.peakLabel} ${formatLocalTime(best, lon).slice(0, 5)}`;

  const compass = localizeCompass(dict, geom.moon.azimuth);
  const directionDe = `${compass} (${Math.round(geom.moon.azimuth)}°) · ${dict.inspector.altitudeShort} ${geom.moon.apparentAltitude.toFixed(1)}°`;

  const sideRule =
    Math.abs(geom.dazSigned) < 1.5
      ? dict.guide.almostVertical
      : geom.dazSigned > 0
        ? dict.guide.rightOfSunset(
            degreesToHandRule(geom.dazSigned, dict),
            Math.abs(geom.dazSigned).toFixed(1),
          )
        : dict.guide.leftOfSunset(
            degreesToHandRule(geom.dazSigned, dict),
            Math.abs(geom.dazSigned).toFixed(1),
          );

  const altRule = degreesToHandRule(geom.moon.apparentAltitude, dict);
  const handRuleDe = dict.guide.handRuleFull(altRule, sideRule);

  const brightAnchor = nearbyPlanets.find((p) => p.magnitude < 1.8 && p.separationDeg <= 28);
  let planetAnchorDe: string | null = null;
  if (brightAnchor) {
    const horiz =
      Math.abs(brightAnchor.dAzFromMoon) < 1.5
        ? dict.guide.planetDirect
        : brightAnchor.dAzFromMoon > 0
          ? dict.guide.planetLeftOf
          : dict.guide.planetRightOf;
    const vert =
      Math.abs(brightAnchor.dAltFromMoon) < 1.5
        ? dict.guide.planetSameHeight
        : brightAnchor.dAltFromMoon > 0
          ? dict.guide.planetBelow
          : dict.guide.planetAbove;
    planetAnchorDe = dict.guide.planetAnchor(
      brightAnchor.separationDeg.toFixed(1),
      vert,
      horiz,
      dict.planets[brightAnchor.id],
      brightAnchor.magnitude.toFixed(1),
    );
  }

  let verdictDe: string;
  if (astro < 0.05) {
    verdictDe = dict.guide.verdictAstroWeak;
  } else if (weather && sky < 0.25) {
    verdictDe = dict.guide.verdictCloudy(
      dict.criteria.zoneShort(evaluation.criterion, evaluation.zone),
    );
  } else if (combinedProbabilityPct >= 70) {
    verdictDe = dict.guide.verdictHigh;
  } else if (combinedProbabilityPct >= 35) {
    verdictDe = dict.guide.verdictMedium;
  } else {
    verdictDe = dict.guide.verdictLow;
  }

  let equipmentTipDe: string;
  if (evaluation.zone === 'A') {
    equipmentTipDe = dict.guide.equipA;
  } else if (evaluation.zone === 'B') {
    equipmentTipDe = dict.guide.equipB;
  } else if (evaluation.zone === 'C' || evaluation.zone === 'D') {
    equipmentTipDe = dict.guide.equipCD;
  } else {
    equipmentTipDe = dict.guide.equipNone;
  }

  const stepsDe = [
    dict.guide.step1(formatLocalTime(new Date(sunset.getTime() - 15 * 60000), lon).slice(0, 5), compass),
    dict.guide.step2,
    dict.guide.step3(formatLocalTime(windowStart, lon).slice(0, 5), altRule),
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

export function evaluateLocalizedInstantCriteria(
  geom: CelestialGeometry,
  ephemeris: EphemerisSnapshot,
  dict: TranslationDict,
): InstantCriteriaSummary {
  const tMs = geom.time.getTime();
  const conjMs = ephemeris.topocentricConjunction.getTime();
  const preConj = ephemeris.crescentType === 'evening' ? tMs < conjMs : tMs > conjMs;

  const instantSnapshot: EphemerisSnapshot = {
    ...ephemeris,
    sunsetOrSunrise: geom.time,
    bestTime: geom.time,
    lagMinutes: geom.moon.apparentAltitude > 0 ? Math.max(1, ephemeris.lagMinutes ?? 1) : -1,
    atBestTime: geom,
    atSunEvent: geom,
  };

  const liveAll = evaluateAllCriteria(instantSnapshot);

  let headlineDe: string;
  let headlineColorHex: string;
  let blockerShort: string | null = null;

  if (preConj) {
    headlineDe = dict.instantHud.preConjHeadline;
    headlineColorHex = '#8a9ba8';
    blockerShort = dict.instantHud.preConjShort;
  } else if (geom.moon.apparentAltitude <= 0) {
    headlineDe = dict.instantHud.belowHorizonHeadline;
    headlineColorHex = '#8a9ba8';
    blockerShort = dict.instantHud.belowHorizonShort;
  } else if (geom.sun.apparentAltitude > 0.25) {
    headlineDe = dict.instantHud.daylightHeadline(geom.sun.apparentAltitude.toFixed(1));
    headlineColorHex = '#f2b749';
    blockerShort = dict.instantHud.daylightShort;
  } else if (geom.arcl < 6.4) {
    headlineDe = dict.instantHud.danjonHeadline(geom.arcl.toFixed(1));
    headlineColorHex = '#e57373';
    blockerShort = dict.instantHud.danjonShort;
  } else if (geom.sun.apparentAltitude > -1.2) {
    headlineDe = dict.instantHud.sunsetBrightHeadline;
    headlineColorHex = '#ffbe63';
  } else {
    headlineDe = dict.instantHud.twilightHeadline(geom.sun.apparentAltitude.toFixed(1));
    headlineColorHex = '#7de068';
  }

  const rows: InstantCriteriaRow[] = (['odeh', 'yallop', 'saao', 'diyanet'] as CriterionId[]).map(
    (id) => {
      const ev = liveAll[id];
      const valueText =
        id === 'diyanet'
          ? `${geom.arcl.toFixed(1)}° / ${geom.moon.altitude.toFixed(1)}°`
          : ev.score !== null
            ? (ev.score >= 0 ? '+' : '') + ev.score.toFixed(2)
            : '—';

      if (blockerShort) {
        return {
          id,
          name: dict.criteria.shortNames[id],
          statusDe: blockerShort,
          valueText,
          colorHex: headlineColorHex,
        };
      }

      return {
        id,
        name: dict.criteria.shortNames[id],
        statusDe: dict.criteria.zoneShort(id, ev.zone),
        valueText,
        colorHex: ev.colorHex === '#FFFFFF' ? '#9eb0c9' : ev.colorHex,
      };
    },
  );

  return {
    headlineDe,
    headlineColorHex,
    blocked: blockerShort !== null,
    rows,
  };
}
