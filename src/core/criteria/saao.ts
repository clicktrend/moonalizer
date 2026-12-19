import { CriterionEvaluation, EphemerisSnapshot, VisibilityZone, ZoneMeta } from '../types';

export const SAAO_ZONES: readonly ZoneMeta[] = [
  {
    zone: 'A',
    labelDe: 'Mit bloßem Auge sichtbar (SAAO)',
    shortLabelDe: 'Bloßes Auge',
    colorHex: '#43A02F',
    alpha: 0.65,
  },
  {
    zone: 'C',
    labelDe: 'Mit optischer Hilfe sichtbar (SAAO)',
    shortLabelDe: 'Optische Hilfe',
    colorHex: '#FFA726',
    alpha: 0.65,
  },
  {
    zone: 'invisible',
    labelDe: 'Nicht sichtbar (unterhalb SAAO-Grenze)',
    shortLabelDe: 'Nicht sichtbar',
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
  return SAAO_ZONES.find((z) => z.zone === zone) ?? SAAO_ZONES[2];
}

function isPreConjunction(ephemeris: EphemerisSnapshot): boolean {
  if (!ephemeris.sunsetOrSunrise) return false;
  const conj = ephemeris.topocentricConjunction.getTime();
  const sunT = ephemeris.sunsetOrSunrise.getTime();
  return ephemeris.crescentType === 'evening' ? sunT < conj : sunT > conj;
}

/**
 * Evaluates the South African Astronomical Observatory (SAAO) Criterion (Caldwell & Laney, 1993)
 * at local sunset/sunrise using DAZ and ARCV.
 */
export function evaluateSaao(ephemeris: EphemerisSnapshot): CriterionEvaluation {
  if (isPreConjunction(ephemeris)) {
    const meta = metaFor('before-conjunction');
    return {
      criterion: 'saao',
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
      criterion: 'saao',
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

  const { arcv, daz, arcl } = ephemeris.atSunEvent;
  const dazClamped = Math.min(daz, 22);
  // SAAO naked-eye threshold curve at sunset (degrees)
  const nakedThreshold = 10.3743 - 0.0137 * dazClamped - 0.0097 * dazClamped * dazClamped;
  // Optical aid threshold (~3.2° lower, subject to Danjon limit)
  const opticalThreshold = nakedThreshold - 3.2;
  const margin = arcv - nakedThreshold;

  let zone: VisibilityZone;
  let astroProbability: number;

  if (arcv >= nakedThreshold && arcl >= 7.0) {
    zone = 'A';
    astroProbability = Math.min(0.98, 0.8 + Math.min(margin, 5) * 0.036);
  } else if (arcv >= opticalThreshold && arcl >= 6.4) {
    zone = 'C';
    astroProbability = 0.2 + ((arcv - opticalThreshold) / 3.2) * 0.45;
  } else {
    zone = 'invisible';
    astroProbability = 0;
  }

  const meta = metaFor(zone);
  return {
    criterion: 'saao',
    zone,
    score: margin,
    astroProbability,
    labelDe: meta.labelDe,
    shortLabelDe: meta.shortLabelDe,
    colorHex: meta.colorHex,
  };
}
