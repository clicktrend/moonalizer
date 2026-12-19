import { CriterionEvaluation, EphemerisSnapshot, VisibilityZone, ZoneMeta } from '../types';

export const YALLOP_ZONES: readonly ZoneMeta[] = [
  {
    zone: 'A',
    labelDe: 'A · Leicht mit bloßem Auge sichtbar',
    shortLabelDe: 'A · Leicht sichtbar',
    colorHex: '#2E9E44',
    alpha: 0.65,
  },
  {
    zone: 'B',
    labelDe: 'B · Unter optimalen Bedingungen sichtbar',
    shortLabelDe: 'B · Optimale Bedingungen',
    colorHex: '#8BC34A',
    alpha: 0.65,
  },
  {
    zone: 'C',
    labelDe: 'C · Optische Hilfe zum Auffinden evtl. nötig',
    shortLabelDe: 'C · Evtl. Fernglas',
    colorHex: '#FFE020',
    alpha: 0.65,
  },
  {
    zone: 'D',
    labelDe: 'D · Nur mit optischer Hilfe sichtbar',
    shortLabelDe: 'D · Nur Fernglas',
    colorHex: '#FFA726',
    alpha: 0.65,
  },
  {
    zone: 'E',
    labelDe: 'E · Auch mit Teleskop nicht sichtbar',
    shortLabelDe: 'E · Nicht sichtbar',
    colorHex: '#E57373',
    alpha: 0.48,
  },
  {
    zone: 'F',
    labelDe: 'F · Unterhalb des Danjon-Limits',
    shortLabelDe: 'F · Danjon-Limit',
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
  return YALLOP_ZONES.find((z) => z.zone === zone) ?? YALLOP_ZONES[5];
}

function isPreConjunction(ephemeris: EphemerisSnapshot): boolean {
  if (!ephemeris.sunsetOrSunrise) return false;
  const conj = ephemeris.topocentricConjunction.getTime();
  const sunT = ephemeris.sunsetOrSunrise.getTime();
  return ephemeris.crescentType === 'evening' ? sunT < conj : sunT > conj;
}

/**
 * Evaluates B. D. Yallop (1997) Criterion (HMNAO Technical Note No. 69).
 *
 * q = (ARCV - (11.8371 - 6.3226*W' + 0.7319*W'^2 - 0.1018*W'^3)) / 10
 */
export function evaluateYallop(ephemeris: EphemerisSnapshot): CriterionEvaluation {
  if (isPreConjunction(ephemeris)) {
    const meta = metaFor('before-conjunction');
    return {
      criterion: 'yallop',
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
      criterion: 'yallop',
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
  const poly = 11.8371 - 6.3226 * w + 0.7319 * w * w - 0.1018 * w * w * w;
  const q = (arcv - poly) / 10;

  let zone: VisibilityZone;
  let astroProbability: number;

  if (q > 0.216) {
    zone = 'A';
    astroProbability = Math.min(0.99, 0.88 + Math.min(q - 0.216, 0.5) * 0.22);
  } else if (q > -0.014) {
    zone = 'B';
    astroProbability = 0.62 + ((q - -0.014) / (0.216 - -0.014)) * 0.24;
  } else if (q > -0.16) {
    zone = 'C';
    astroProbability = 0.35 + ((q - -0.16) / (-0.014 - -0.16)) * 0.25;
  } else if (q > -0.232) {
    zone = 'D';
    astroProbability = 0.14 + ((q - -0.232) / (-0.16 - -0.232)) * 0.19;
  } else if (q > -0.293) {
    zone = 'E';
    astroProbability = 0.03;
  } else {
    zone = 'F';
    astroProbability = 0;
  }

  const meta = metaFor(zone);
  return {
    criterion: 'yallop',
    zone,
    score: q,
    astroProbability,
    labelDe: meta.labelDe,
    shortLabelDe: meta.shortLabelDe,
    colorHex: meta.colorHex,
  };
}
