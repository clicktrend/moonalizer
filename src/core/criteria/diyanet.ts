import { CriterionEvaluation, EphemerisSnapshot, VisibilityZone, ZoneMeta } from '../types';

export const DIYANET_ZONES: readonly ZoneMeta[] = [
  {
    zone: 'A',
    labelDe: 'Kriterium erfüllt (Elongation ≥ 8° & Höhe ≥ 5°)',
    shortLabelDe: 'Erfüllt (≥8° / ≥5°)',
    colorHex: '#2E9E44',
    alpha: 0.65,
  },
  {
    zone: 'invisible',
    labelDe: 'Kriterium nicht erfüllt',
    shortLabelDe: 'Nicht erfüllt',
    colorHex: '#FFFFFF',
    alpha: 0.0,
  },
  {
    zone: 'moonset-before-sunset',
    labelDe: 'Monduntergang vor Sonnenuntergang',
    shortLabelDe: 'Mond vor Sonne weg',
    colorHex: '#CFD8DC',
    alpha: 0.58,
  },
  {
    zone: 'before-conjunction',
    labelDe: 'Vor der Konjunktion',
    shortLabelDe: 'Vor Konjunktion',
    colorHex: '#6B7B83',
    alpha: 0.68,
  },
] as const;

function metaFor(zone: VisibilityZone): ZoneMeta {
  return DIYANET_ZONES.find((z) => z.zone === zone) ?? DIYANET_ZONES[1];
}

function isPreConjunction(ephemeris: EphemerisSnapshot): boolean {
  if (!ephemeris.sunsetOrSunrise) return false;
  const conj = ephemeris.geocentricConjunction.getTime();
  const sunT = ephemeris.sunsetOrSunrise.getTime();
  return ephemeris.crescentType === 'evening' ? sunT < conj : sunT > conj;
}

/**
 * Evaluates the Diyanet / Istanbul 2016 Unified Hijri Calendar Criterion at sunset:
 * Elongation (ARCL) >= 8.0° AND Moon altitude >= 5.0° after conjunction.
 */
export function evaluateDiyanet(ephemeris: EphemerisSnapshot): CriterionEvaluation {
  if (isPreConjunction(ephemeris)) {
    const meta = metaFor('before-conjunction');
    return {
      criterion: 'diyanet',
      zone: meta.zone,
      score: null,
      astroProbability: 0,
      labelDe: meta.labelDe,
      shortLabelDe: meta.shortLabelDe,
      colorHex: meta.colorHex,
    };
  }

  if (
    !ephemeris.sunsetOrSunrise ||
    ephemeris.lagMinutes === null ||
    ephemeris.lagMinutes <= 0 ||
    !ephemeris.atSunEvent
  ) {
    const meta = metaFor('moonset-before-sunset');
    return {
      criterion: 'diyanet',
      zone: meta.zone,
      score: null,
      astroProbability: 0,
      labelDe:
        ephemeris.crescentType === 'evening'
          ? meta.labelDe
          : 'Mondaufgang nach Sonnenaufgang',
      shortLabelDe: meta.shortLabelDe,
      colorHex: meta.colorHex,
    };
  }

  const { arcl, moon } = ephemeris.atSunEvent;
  const alt = moon.altitude;
  // Margin is the minimum surplus over both thresholds
  const margin = Math.min(arcl - 8.0, alt - 5.0);
  const meets = arcl >= 8.0 && alt >= 5.0;

  const zone: VisibilityZone = meets ? 'A' : 'invisible';
  const astroProbability = meets ? Math.min(0.98, 0.72 + Math.min(margin, 5) * 0.05) : 0.08;
  const meta = metaFor(zone);

  return {
    criterion: 'diyanet',
    zone,
    score: margin,
    astroProbability,
    labelDe: meta.labelDe,
    shortLabelDe: meta.shortLabelDe,
    colorHex: meta.colorHex,
  };
}
