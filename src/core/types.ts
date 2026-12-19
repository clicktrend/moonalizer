export type CriterionId = 'odeh' | 'yallop' | 'saao' | 'diyanet';

export type CrescentType = 'evening' | 'morning';

export type VisibilityZone =
  | 'A' // Easily visible with naked eye
  | 'B' // Visible with naked eye under perfect conditions
  | 'C' // Visible with optical aid (or may need optical aid)
  | 'D' // Will need optical aid (Yallop D) or not visible (Odeh/SAAO/Diyanet)
  | 'E' // Yallop: not visible with telescope
  | 'F' // Yallop: below Danjon limit
  | 'invisible' // Above horizon, but not visible
  | 'moonset-before-sunset' // Lag <= 0 (or moonrise after sunrise for morning)
  | 'before-conjunction'; // Sunset before topocentric conjunction

export interface ObserverLocation {
  lat: number;
  lon: number;
  elevationMeters?: number;
  name?: string;
}

export interface AtmosphericConditions {
  temperatureC?: number;
  pressureHpa?: number;
}

export interface HorizontalPosition {
  azimuth: number; // degrees, 0=North, 90=East, 180=South, 270=West
  altitude: number; // degrees, unrefracted
  apparentAltitude: number; // degrees, refracted (with temp/pressure)
}

export interface PlanetMarker {
  id: 'Venus' | 'Mercury' | 'Jupiter' | 'Saturn' | 'Mars';
  nameDe: string;
  azimuth: number;
  apparentAltitude: number;
  magnitude: number;
  separationDeg: number; // angular distance from Moon
  dAzFromMoon: number; // positive = right of Moon, negative = left
  dAltFromMoon: number; // positive = above Moon, negative = below
}

export interface EphemerisSnapshot {
  dateStr: string; // YYYY-MM-DD (local civil date of observation)
  crescentType: CrescentType;
  observer: ObserverLocation;
  geocentricConjunction: Date;
  topocentricConjunction: Date;
  sunsetOrSunrise: Date | null;
  moonsetOrMoonrise: Date | null;
  bestTime: Date | null;
  lagMinutes: number | null; // positive = moon sets after sun (evening) / rises before sun (morning)
  moonAgeHours: number | null; // hours since geocentric conjunction at sunset/sunrise
  /** Topocentric values at Best Time (used by Odeh & Yallop) */
  atBestTime: CelestialGeometry | null;
  /** Topocentric values at Sunset/Sunrise (used by SAAO & Diyanet) */
  atSunEvent: CelestialGeometry | null;
}

export interface CelestialGeometry {
  time: Date;
  sun: HorizontalPosition;
  moon: HorizontalPosition;
  /** Moon altitude minus Sun altitude (degrees, unrefracted, signed) */
  arcv: number;
  /** Signed azimuth difference (Moon - Sun, degrees in [-180, 180]) */
  dazSigned: number;
  /** Absolute azimuth difference (degrees) */
  daz: number;
  /** Topocentric spherical arc of light / elongation (degrees) */
  arcl: number;
  /** Topocentric lunar semi-diameter (arcminutes) */
  semiDiameterArcmin: number;
  /** Topocentric crescent width W' (arcminutes) */
  crescentWidthArcmin: number;
  /** Illuminated fraction of lunar disk (0..1) */
  illuminationFraction: number;
  /** Topocentric distance to Moon (km) */
  moonDistanceKm: number;
  /**
   * Position angle of the Sun relative to the Moon in the local horizontal frame (radians).
   * 0 = straight up (zenith), +PI/2 = right, PI = straight down (horizon / boat crescent), -PI/2 = left.
   */
  brightLimbAngleRad: number;
}

export interface CriterionEvaluation {
  criterion: CriterionId;
  zone: VisibilityZone;
  /** Primary numeric score: Odeh V, Yallop q, SAAO margin, or Diyanet margin */
  score: number | null;
  /** Continuous astronomical visibility index normalized to 0..1 for combined weather probability */
  astroProbability: number;
  labelDe: string;
  shortLabelDe: string;
  colorHex: string;
}

export interface SightingAnalysis {
  ephemeris: EphemerisSnapshot;
  evaluation: CriterionEvaluation;
  allCriteria: Record<CriterionId, CriterionEvaluation>;
  nearbyPlanets: PlanetMarker[];
  trajectory: TrajectorySample[];
}

export interface TrajectorySample {
  time: Date;
  offsetFromSunEventMin: number;
  sun: HorizontalPosition;
  moon: HorizontalPosition;
  brightLimbAngleRad: number;
  illuminationFraction: number;
}

export interface ZoneMeta {
  zone: VisibilityZone;
  labelDe: string;
  shortLabelDe: string;
  colorHex: string;
  alpha: number;
}

export interface GridComputationRequest {
  dateStr: string;
  criterion: CriterionId;
  crescentType: CrescentType;
  latStep: number;
  lonStep: number;
}

export interface GridComputationResult {
  dateStr: string;
  criterion: CriterionId;
  crescentType: CrescentType;
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
  latStep: number;
  lonStep: number;
  rows: number;
  cols: number;
  /** Encoded zone index per cell (row-major, north to south, west to east) */
  zoneIndices: Uint8Array;
  /** Continuous score per cell (NaN for impossible zones) */
  scores: Float32Array;
  geocentricConjunctionIso: string;
  computeMs: number;
}

export interface WeatherForecast {
  source: 'open-meteo-forecast' | 'open-meteo-archive' | 'open-meteo-climatology';
  timeIso: string;
  elevationMeters: number;
  temperatureC: number | null;
  pressureHpa: number | null;
  cloudCoverTotalPct: number | null;
  cloudCoverLowPct: number | null;
  cloudCoverMidPct: number | null;
  cloudCoverHighPct: number | null;
  visibilityMeters: number | null;
  relativeHumidityPct: number | null;
  aerosolOpticalDepth: number | null;
  /** 0..1 clear-horizon probability derived from low/mid/high clouds, visibility, and AOD */
  skyTransparencyScore: number;
  summaryDe: string;
  climatologySampleYears?: number;
}

export interface LaypersonGuide {
  combinedProbabilityPct: number;
  verdictDe: string;
  timeWindowDe: string | null;
  directionDe: string | null;
  handRuleDe: string | null;
  planetAnchorDe: string | null;
  equipmentTipDe: string;
  stepsDe: string[];
}
