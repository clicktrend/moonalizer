import {
  AtmosphericConditions,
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
