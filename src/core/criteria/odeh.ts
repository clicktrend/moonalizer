import { CriterionEvaluation, EphemerisSnapshot, VisibilityZone, ZoneMeta } from '../types';

export const ODEH_ZONES: readonly ZoneMeta[] = [
  {
    zone: 'A',
    labelDe: 'Leicht mit bloßem Auge sichtbar',
    shortLabelDe: 'Bloßes Auge',
    colorHex: '#43A02F',
    alpha: 0.65,
  },
  {
    zone: 'B',
    labelDe: 'Bei optimalen Bedingungen mit bloßem Auge sichtbar',
    shortLabelDe: 'Evtl. bloßes Auge',
    colorHex: '#FFE020',
    alpha: 0.65,
  },
  {
    zone: 'C',
    labelDe: 'Nur mit optischen Hilfsmitteln sichtbar',
    shortLabelDe: 'Nur Fernglas/Teleskop',
    colorHex: '#FFA726',
    alpha: 0.65,
  },
  {
    zone: 'invisible',
    labelDe: 'Mond über Horizont, aber nicht sichtbar',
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
  return ODEH_ZONES.find((z) => z.zone === zone) ?? ODEH_ZONES[3];
}

function isPreConjunction(ephemeris: EphemerisSnapshot): boolean {
  if (!ephemeris.sunsetOrSunrise) return false;
  const conj = ephemeris.topocentricConjunction.getTime();
  const sunT = ephemeris.sunsetOrSunrise.getTime();
  return ephemeris.crescentType === 'evening' ? sunT < conj : sunT > conj;
}

/**
 * Evaluates Mohammad Odeh (2006) Crescent Visibility Criterion (Experimental Astronomy 18, 39–64).
 *
 * V = ARCV - (-0.1018 * W'^3 + 0.7319 * W'^2 - 6.3226 * W' + 7.1651)
 * - Zone A (V >= 5.65): Visible by naked eye
 * - Zone B (2.00 <= V < 5.65): Visible by naked eye under perfect conditions / optical aid
 * - Zone C (-0.96 <= V < 2.00): Visible by optical aid only
 * - Zone D (V < -0.96): Not visible
 */
export function evaluateOdeh(ephemeris: EphemerisSnapshot): CriterionEvaluation {
  if (isPreConjunction(ephemeris)) {
    const meta = metaFor('before-conjunction');
    return {
      criterion: 'odeh',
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
    !ephemeris.atBestTime
  ) {
    const meta = metaFor('moonset-before-sunset');
    return {
      criterion: 'odeh',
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

  const { arcv, crescentWidthArcmin: w } = ephemeris.atBestTime;
  const poly = -0.1018 * w * w * w + 0.7319 * w * w - 6.3226 * w + 7.1651;
  const v = arcv - poly;

  let zone: VisibilityZone;
  let astroProbability: number;

  if (v >= 5.65) {
    zone = 'A';
    astroProbability = Math.min(0.99, 0.85 + Math.min(v - 5.65, 6) * 0.023);
  } else if (v >= 2.0) {
    zone = 'B';
    astroProbability = 0.45 + ((v - 2.0) / (5.65 - 2.0)) * 0.38;
  } else if (v >= -0.96) {
    zone = 'C';
    astroProbability = 0.12 + ((v - -0.96) / (2.0 - -0.96)) * 0.3;
  } else {
    zone = 'invisible';
    astroProbability = 0;
  }

  const meta = metaFor(zone);
  return {
    criterion: 'odeh',
    zone,
    score: v,
    astroProbability,
    labelDe: meta.labelDe,
    shortLabelDe: meta.shortLabelDe,
    colorHex: meta.colorHex,
  };
}
