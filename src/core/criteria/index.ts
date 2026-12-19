import {
  AtmosphericConditions,
  CelestialGeometry,
  CrescentType,
  CriterionEvaluation,
  CriterionId,
  EphemerisSnapshot,
  ObserverLocation,
  SightingAnalysis,
  ZoneMeta,
} from '../types';
import {
  computeEphemerisSnapshot,
  computeSkyTrajectory,
  findNearbyPlanets,
} from '../ephemeris';
import { evaluateOdeh, ODEH_ZONES } from './odeh';
import { evaluateYallop, YALLOP_ZONES } from './yallop';
import { evaluateSaao, SAAO_ZONES } from './saao';
import { evaluateDiyanet, DIYANET_ZONES } from './diyanet';

export interface CriterionInfo {
  id: CriterionId;
  name: string;
  reference: string;
  scoreLabel: string;
  evaluationMoment: 'best-time' | 'sun-event';
  zones: readonly ZoneMeta[];
  evaluate: (ephemeris: EphemerisSnapshot) => CriterionEvaluation;
}

export const CRITERIA: Record<CriterionId, CriterionInfo> = {
  odeh: {
    id: 'odeh',
    name: 'Odeh (2006)',
    reference: 'ICOP / Experimental Astronomy 18',
    scoreLabel: 'V-Wert',
    evaluationMoment: 'best-time',
    zones: ODEH_ZONES,
    evaluate: evaluateOdeh,
  },
  yallop: {
    id: 'yallop',
    name: 'Yallop (1997)',
    reference: 'HMNAO Technical Note No. 69',
    scoreLabel: 'q-Wert',
    evaluationMoment: 'best-time',
    zones: YALLOP_ZONES,
    evaluate: evaluateYallop,
  },
  saao: {
    id: 'saao',
    name: 'SAAO (1993)',
    reference: 'Caldwell & Laney / Südafrika',
    scoreLabel: 'ARCV-Überschuss',
    evaluationMoment: 'sun-event',
    zones: SAAO_ZONES,
    evaluate: evaluateSaao,
  },
  diyanet: {
    id: 'diyanet',
    name: 'Diyanet / Istanbul',
    reference: '8° Elongation · 5° Höhe',
    scoreLabel: 'Schwellen-Abstand',
    evaluationMoment: 'sun-event',
    zones: DIYANET_ZONES,
    evaluate: evaluateDiyanet,
  },
};

export function evaluateAllCriteria(
  ephemeris: EphemerisSnapshot,
): Record<CriterionId, CriterionEvaluation> {
  return {
    odeh: evaluateOdeh(ephemeris),
    yallop: evaluateYallop(ephemeris),
    saao: evaluateSaao(ephemeris),
    diyanet: evaluateDiyanet(ephemeris),
  };
}

export interface InstantCriteriaRow {
  id: CriterionId;
  name: string;
  statusDe: string;
  valueText: string;
  colorHex: string;
}

export interface InstantCriteriaSummary {
  /** Overall real-time sky blocker/phase header at the scrubbed minute */
  headlineDe: string;
  headlineColorHex: string;
  blocked: boolean;
  rows: InstantCriteriaRow[];
}

/**
 * Evaluates all 4 criteria dynamically at any scrubbed instant `geom` along the timeline.
 * Accounts for real-time physical blockers: pre-conjunction, Moon below horizon,
 * Sun still above horizon (daylight sky), and Danjon limit (ARCL < 6.4°).
 */
export function evaluateInstantCriteria(
  geom: CelestialGeometry,
  ephemeris: EphemerisSnapshot,
): InstantCriteriaSummary {
  const tMs = geom.time.getTime();
  const conjMs = ephemeris.topocentricConjunction.getTime();
  const preConj =
    ephemeris.crescentType === 'evening' ? tMs < conjMs : tMs > conjMs;

  // Build an instantaneous snapshot so all 4 criteria formulas run with live geometry at time `t`
  const instantSnapshot: EphemerisSnapshot = {
    ...ephemeris,
    sunsetOrSunrise: geom.time,
    bestTime: geom.time,
    lagMinutes: geom.moon.apparentAltitude > 0 ? Math.max(1, ephemeris.lagMinutes ?? 1) : -1,
    atBestTime: geom,
    atSunEvent: geom,
  };

  const liveAll = evaluateAllCriteria(instantSnapshot);

  // Determine real-time sky blocker at this exact scrubbed minute
  let headlineDe: string;
  let headlineColorHex: string;
  let blockerShortDe: string | null = null;

  if (preConj) {
    headlineDe = 'Vor Konjunktion · Kein Neumond';
    headlineColorHex = '#8a9ba8';
    blockerShortDe = 'Vor Konjunktion';
  } else if (geom.moon.apparentAltitude <= 0) {
    headlineDe = 'Mond unter dem Horizont';
    headlineColorHex = '#8a9ba8';
    blockerShortDe = 'Unter Horizont';
  } else if (geom.sun.apparentAltitude > 0.25) {
    headlineDe = `Sonne noch oben (+${geom.sun.apparentAltitude.toFixed(1)}°)`;
    headlineColorHex = '#f2b749';
    blockerShortDe = 'Taghimmel';
  } else if (geom.arcl < 6.4) {
    headlineDe = `Danjon-Limit (ARCL ${geom.arcl.toFixed(1)}° < 6,4°)`;
    headlineColorHex = '#e57373';
    blockerShortDe = 'Danjon-Limit';
  } else if (geom.sun.apparentAltitude > -1.2) {
    headlineDe = 'Sonnenuntergang · Himmel sehr hell';
    headlineColorHex = '#ffbe63';
  } else {
    headlineDe = `Dämmerung · Sonne ${geom.sun.apparentAltitude.toFixed(1)}°`;
    headlineColorHex = '#7de068';
  }

  const shortNames: Record<CriterionId, string> = {
    odeh: 'Odeh',
    yallop: 'Yallop',
    saao: 'SAAO',
    diyanet: 'Diyanet',
  };

  const rows: InstantCriteriaRow[] = (['odeh', 'yallop', 'saao', 'diyanet'] as CriterionId[]).map(
    (id) => {
      const ev = liveAll[id];
      const valueText =
        id === 'diyanet'
          ? `${geom.arcl.toFixed(1)}° / ${geom.moon.altitude.toFixed(1)}°`
          : ev.score !== null
            ? (ev.score >= 0 ? '+' : '') + ev.score.toFixed(2)
            : '—';

      if (blockerShortDe) {
        return {
          id,
          name: shortNames[id],
          statusDe: blockerShortDe,
          valueText,
          colorHex: headlineColorHex,
        };
      }

      return {
        id,
        name: shortNames[id],
        statusDe: ev.shortLabelDe,
        valueText,
        colorHex: ev.colorHex === '#FFFFFF' ? '#9eb0c9' : ev.colorHex,
      };
    },
  );

  return {
    headlineDe,
    headlineColorHex,
    blocked: blockerShortDe !== null,
    rows,
  };
}

/**
 * Full single-location analysis including all 4 criteria, nearby planets, and sky trajectory.
 */
export function analyzeLocation(
  dateStr: string,
  location: ObserverLocation,
  criterion: CriterionId = 'odeh',
  crescentType: CrescentType = 'evening',
  atmosphere?: AtmosphericConditions,
): SightingAnalysis {
  const ephemeris = computeEphemerisSnapshot(dateStr, location, crescentType, atmosphere);
  const allCriteria = evaluateAllCriteria(ephemeris);
  const evaluation = allCriteria[criterion];

  const refGeom = ephemeris.atBestTime ?? ephemeris.atSunEvent;
  const nearbyPlanets =
    refGeom && ephemeris.sunsetOrSunrise
      ? findNearbyPlanets(refGeom.time, location, refGeom.moon, atmosphere)
      : [];

  const trajectory = ephemeris.sunsetOrSunrise
    ? computeSkyTrajectory(
        ephemeris.sunsetOrSunrise,
        ephemeris.moonsetOrMoonrise,
        location,
        crescentType,
        atmosphere,
      )
    : [];

  return {
    ephemeris,
    evaluation,
    allCriteria,
    nearbyPlanets,
    trajectory,
  };
}
