import * as Astronomy from 'astronomy-engine';
import {
  AtmosphericConditions,
  CelestialGeometry,
  CrescentType,
  EphemerisSnapshot,
  HorizontalPosition,
  ObserverLocation,
  PlanetMarker,
  TrajectorySample,
} from './types';
import { findNearestConjunction } from './hijri';

const AU_KM = 149597870.7;
const MOON_RADIUS_KM = 1737.4;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Shortest signed angular difference (a - b) in degrees within [-180, 180].
 */
export function shortestAngleDeg(a: number, b: number): number {
  let diff = ((a - b + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

/**
 * Saemundsson's (1986) / Meeus atmospheric refraction formula (in degrees) from true (unrefracted)
 * altitude, adjusted for local temperature and pressure (1010 hPa, 10°C standard).
 * Smoothly tapers to 0 below -1° so sub-horizon positions never exhibit step discontinuities.
 */
export function atmosphericRefractionDeg(
  trueAltitudeDeg: number,
  atmosphere?: AtmosphericConditions,
): number {
  if (trueAltitudeDeg <= -10 || trueAltitudeDeg > 90) return 0;
  const h = Math.max(trueAltitudeDeg, -1.0);
  // Saemundsson formula (takes true altitude, returns arcminutes; ~34' at h = -0.57°)
  let rArcmin = 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * DEG2RAD);
  if (trueAltitudeDeg < -1.0) {
    // Linear smooth taper from -1° down to -10° (zero jump, strictly monotonic)
    rArcmin *= (trueAltitudeDeg + 10.0) / 9.0;
  }
  const pressure = atmosphere?.pressureHpa ?? 1010;
  const tempC = atmosphere?.temperatureC ?? 10;
  const scale = (pressure / 1010) * (283 / (273 + tempC));
  return Math.max(0, (rArcmin * scale) / 60);
}

/**
 * Computes unrefracted and apparent (refracted) topocentric horizontal coordinates.
 */
export function getHorizontalPosition(
  body: Astronomy.Body,
  time: Date,
  observer: Astronomy.Observer,
  atmosphere?: AtmosphericConditions,
): { pos: HorizontalPosition; distKm: number } {
  const eq = Astronomy.Equator(body, time, observer, true, true);
  const hor = Astronomy.Horizon(time, observer, eq.ra, eq.dec);
  const refraction = atmosphericRefractionDeg(hor.altitude, atmosphere);
  return {
    pos: {
      azimuth: hor.azimuth,
      altitude: hor.altitude,
      apparentAltitude: hor.altitude + refraction,
    },
    distKm: eq.dist * AU_KM,
  };
}

/**
 * Computes topocentric ecliptic longitude difference (Moon - Sun) in degrees in [-180, 180].
 * Used for finding exact topocentric conjunction (Accurate Times: الاقتران السطحي).
 */
function topocentricEclipticDiffDeg(time: Date, observer: Astronomy.Observer): number {
  const eqMoon = Astronomy.Equator(Astronomy.Body.Moon, time, observer, true, true);
  const eqSun = Astronomy.Equator(Astronomy.Body.Sun, time, observer, true, true);
  const eclMoon = Astronomy.Ecliptic(eqMoon.vec);
  const eclSun = Astronomy.Ecliptic(eqSun.vec);
  return shortestAngleDeg(eclMoon.elon, eclSun.elon);
}

/**
 * Finds the exact topocentric conjunction time near the geocentric conjunction
 * via secant / bracketed refinement (typically differs by 0..120 minutes depending on location).
 */
export function findTopocentricConjunction(
  geocentricConjunction: Date,
  observer: Astronomy.Observer,
): Date {
  // Topocentric conjunction is always within ±3 hours of geocentric conjunction
  let t0 = geocentricConjunction.getTime() - 3 * 3600 * 1000;
  let t1 = geocentricConjunction.getTime() + 3 * 3600 * 1000;
  let f0 = topocentricEclipticDiffDeg(new Date(t0), observer);
  let f1 = topocentricEclipticDiffDeg(new Date(t1), observer);

  if (f0 * f1 > 0) {
    return geocentricConjunction;
  }

  for (let i = 0; i < 18; i++) {
    const tMid = (t0 + t1) / 2;
    const fMid = topocentricEclipticDiffDeg(new Date(tMid), observer);
    if (Math.abs(fMid) < 1e-6 || t1 - t0 < 500) {
      return new Date(tMid);
    }
    if (f0 * fMid <= 0) {
      t1 = tMid;
      f1 = fMid;
    } else {
      t0 = tMid;
      f0 = fMid;
    }
  }
  return new Date((t0 + t1) / 2);
}

/**
 * Computes the position angle of the Sun relative to the Moon in the observer's horizontal frame.
 * 0 = straight up (zenith), +PI/2 = right, PI = straight down (boat crescent), -PI/2 = left.
 */
export function computeBrightLimbAngleRad(
  sunAzDeg: number,
  sunAltDeg: number,
  moonAzDeg: number,
  moonAltDeg: number,
): number {
  const dAz = (sunAzDeg - moonAzDeg) * DEG2RAD;
  const hM = moonAltDeg * DEG2RAD;
  const hS = sunAltDeg * DEG2RAD;
  const y = Math.sin(dAz) * Math.cos(hS);
  const x = Math.cos(hM) * Math.sin(hS) - Math.sin(hM) * Math.cos(hS) * Math.cos(dAz);
  return Math.atan2(y, x);
}

/**
 * Computes exact topocentric crescent geometry at a specific moment.
 */
export function computeCelestialGeometry(
  time: Date,
  observer: Astronomy.Observer,
  atmosphere?: AtmosphericConditions,
): CelestialGeometry {
  const sun = getHorizontalPosition(Astronomy.Body.Sun, time, observer, atmosphere);
  const moon = getHorizontalPosition(Astronomy.Body.Moon, time, observer, atmosphere);

  const arcv = moon.pos.altitude - sun.pos.altitude;
  const dazSigned = shortestAngleDeg(moon.pos.azimuth, sun.pos.azimuth);
  const daz = Math.abs(dazSigned);

  // Exact spherical law of cosines in radians for topocentric arc of light (ARCL)
  const hM = moon.pos.altitude * DEG2RAD;
  const hS = sun.pos.altitude * DEG2RAD;
  const dazRad = daz * DEG2RAD;
  const cosArcl = Math.max(
    -1,
    Math.min(1, Math.sin(hM) * Math.sin(hS) + Math.cos(hM) * Math.cos(hS) * Math.cos(dazRad)),
  );
  const arclRad = Math.acos(cosArcl);
  const arcl = arclRad * RAD2DEG;

  // Topocentric lunar semi-diameter in arcminutes
  const semiDiameterArcmin = Math.asin(Math.min(1, MOON_RADIUS_KM / moon.distKm)) * RAD2DEG * 60;

  // Crescent width W' = SD' * (1 - cos(ARCL)) in arcminutes
  const crescentWidthArcmin = semiDiameterArcmin * (1 - Math.cos(arclRad));
  const illuminationFraction = 0.5 * (1 - Math.cos(arclRad));

  const brightLimbAngleRad = computeBrightLimbAngleRad(
    sun.pos.azimuth,
    sun.pos.apparentAltitude,
    moon.pos.azimuth,
    moon.pos.apparentAltitude,
  );

  return {
    time,
    sun: sun.pos,
    moon: moon.pos,
    arcv,
    dazSigned,
    daz,
    arcl,
    semiDiameterArcmin,
    crescentWidthArcmin,
    illuminationFraction,
    moonDistanceKm: moon.distKm,
    brightLimbAngleRad,
  };
}

/**
 * Finds local sunset (evening) or sunrise (morning) and the associated moonset/moonrise
 * for a given Gregorian date string (YYYY-MM-DD) and observer.
 */
export function computeEphemerisSnapshot(
  dateStr: string,
  location: ObserverLocation,
  crescentType: CrescentType = 'evening',
  atmosphere?: AtmosphericConditions,
  precomputedGeoConjunction?: Date,
  skipTopocentricConjunction = false,
): EphemerisSnapshot {
  const elevation = location.elevationMeters ?? 0;
  const observer = new Astronomy.Observer(location.lat, location.lon, elevation);

  const geocentricConjunction = precomputedGeoConjunction ?? findNearestConjunction(dateStr);
  const topocentricConjunction = skipTopocentricConjunction
    ? geocentricConjunction
    : findTopocentricConjunction(geocentricConjunction, observer);

  // Estimate local solar noon (for evening sunset) or local midnight (for morning sunrise)
  // Local UTC offset in hours ≈ lon / 15
  const baseMidnightUtc = new Date(`${dateStr}T00:00:00Z`).getTime();
  const lonOffsetMs = (location.lon / 15) * 3600 * 1000;

  let sunEvent: Date | null = null;
  let moonEvent: Date | null = null;
  let lagMinutes: number | null = null;
  let bestTime: Date | null = null;

  if (crescentType === 'evening') {
    // Search for sunset starting near local solar noon (12:00 local mean time)
    const approxLocalNoon = new Date(baseMidnightUtc + 12 * 3600 * 1000 - lonOffsetMs);
    const sunSet = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      observer,
      -1,
      approxLocalNoon,
      1,
      elevation,
    );
    sunEvent = sunSet ? sunSet.date : null;

    if (sunEvent) {
      // Find the moonset closest to sunset (search from 10h before sunset over a 24h window)
      const searchStart = new Date(sunEvent.getTime() - 10 * 3600 * 1000);
      const m1 = Astronomy.SearchRiseSet(
        Astronomy.Body.Moon,
        observer,
        -1,
        searchStart,
        1.1,
        elevation,
      );
      if (m1) {
        // Check if there is a second moonset even closer to sunset
        const m2 = Astronomy.SearchRiseSet(
          Astronomy.Body.Moon,
          observer,
          -1,
          new Date(m1.date.getTime() + 60 * 60 * 1000),
          1.1,
          elevation,
        );
        let chosen = m1.date;
        if (
          m2 &&
          Math.abs(m2.date.getTime() - sunEvent.getTime()) <
            Math.abs(m1.date.getTime() - sunEvent.getTime())
        ) {
          chosen = m2.date;
        }
        moonEvent = chosen;
        lagMinutes = (moonEvent.getTime() - sunEvent.getTime()) / 60000;
        if (lagMinutes > 0) {
          // Yallop / Odeh Best Time: sunset + (4/9) * lag
          bestTime = new Date(sunEvent.getTime() + (4 / 9) * lagMinutes * 60000);
        }
      }
    }
  } else {
    // Morning / Last Crescent: search for sunrise starting near local midnight
    const approxLocalMidnight = new Date(baseMidnightUtc - lonOffsetMs);
    const sunRise = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      observer,
      +1,
      approxLocalMidnight,
      1,
      elevation,
    );
    sunEvent = sunRise ? sunRise.date : null;

    if (sunEvent) {
      const searchStart = new Date(sunEvent.getTime() - 10 * 3600 * 1000);
      const m1 = Astronomy.SearchRiseSet(
        Astronomy.Body.Moon,
        observer,
        +1,
        searchStart,
        1.1,
        elevation,
      );
      if (m1) {
        const m2 = Astronomy.SearchRiseSet(
          Astronomy.Body.Moon,
          observer,
          +1,
          new Date(m1.date.getTime() + 60 * 60 * 1000),
          1.1,
          elevation,
        );
        let chosen = m1.date;
        if (
          m2 &&
          Math.abs(m2.date.getTime() - sunEvent.getTime()) <
            Math.abs(m1.date.getTime() - sunEvent.getTime())
        ) {
          chosen = m2.date;
        }
        moonEvent = chosen;
        // For morning crescent, positive lag means moon rises BEFORE sun
        lagMinutes = (sunEvent.getTime() - moonEvent.getTime()) / 60000;
        if (lagMinutes > 0) {
          bestTime = new Date(sunEvent.getTime() - (4 / 9) * lagMinutes * 60000);
        }
      }
    }
  }

  const atSunEvent = sunEvent ? computeCelestialGeometry(sunEvent, observer, atmosphere) : null;
  const atBestTime = bestTime ? computeCelestialGeometry(bestTime, observer, atmosphere) : null;
  const moonAgeHours = sunEvent
    ? (sunEvent.getTime() - geocentricConjunction.getTime()) / 3600000
    : null;

  return {
    dateStr,
    crescentType,
    observer: location,
    geocentricConjunction,
    topocentricConjunction,
    sunsetOrSunrise: sunEvent,
    moonsetOrMoonrise: moonEvent,
    bestTime,
    lagMinutes,
    moonAgeHours,
    atBestTime,
    atSunEvent,
  };
}

/**
 * Finds bright naked-eye planets near the western/eastern horizon to serve as orientation anchors.
 */
export function findNearbyPlanets(
  time: Date,
  location: ObserverLocation,
  moonPos: HorizontalPosition,
  atmosphere?: AtmosphericConditions,
): PlanetMarker[] {
  const observer = new Astronomy.Observer(
    location.lat,
    location.lon,
    location.elevationMeters ?? 0,
  );
  const bodies: Array<{ body: Astronomy.Body; id: PlanetMarker['id']; nameDe: string }> = [
    { body: Astronomy.Body.Venus, id: 'Venus', nameDe: 'Venus' },
    { body: Astronomy.Body.Mercury, id: 'Mercury', nameDe: 'Merkur' },
    { body: Astronomy.Body.Jupiter, id: 'Jupiter', nameDe: 'Jupiter' },
    { body: Astronomy.Body.Saturn, id: 'Saturn', nameDe: 'Saturn' },
    { body: Astronomy.Body.Mars, id: 'Mars', nameDe: 'Mars' },
  ];

  const markers: PlanetMarker[] = [];
  for (const item of bodies) {
    const { pos } = getHorizontalPosition(item.body, time, observer, atmosphere);
    if (pos.apparentAltitude < -2) continue;

    const dAz = shortestAngleDeg(pos.azimuth, moonPos.azimuth);
    const dAlt = pos.apparentAltitude - moonPos.apparentAltitude;
    const separationDeg = Math.hypot(dAz * Math.cos(moonPos.apparentAltitude * DEG2RAD), dAlt);

    if (separationDeg <= 45) {
      const illum = Astronomy.Illumination(item.body, time);
      markers.push({
        id: item.id,
        nameDe: item.nameDe,
        azimuth: pos.azimuth,
        apparentAltitude: pos.apparentAltitude,
        magnitude: illum.mag,
        separationDeg,
        dAzFromMoon: dAz,
        dAltFromMoon: dAlt,
      });
    }
  }

  return markers.sort((a, b) => a.separationDeg - b.separationDeg);
}

/**
 * Generates Sun & Moon sky trajectory samples starting 2 hours (-120 min) before sunset
 * (for equipment setup, solar alignment & daytime CCD stacking) through +90 min / moonset,
 * used for the interactive Sky View time-scrubber and visual arc.
 */
export function computeSkyTrajectory(
  sunEvent: Date,
  moonEvent: Date | null,
  location: ObserverLocation,
  crescentType: CrescentType,
  atmosphere?: AtmosphericConditions,
): TrajectorySample[] {
  const observer = new Astronomy.Observer(
    location.lat,
    location.lon,
    location.elevationMeters ?? 0,
  );

  const samples: TrajectorySample[] = [];
  const startOffsetMin = crescentType === 'evening' ? -120 : -90;
  let endOffsetMin = crescentType === 'evening' ? 90 : 120;

  if (moonEvent && crescentType === 'evening') {
    const lagMin = (moonEvent.getTime() - sunEvent.getTime()) / 60000;
    endOffsetMin = Math.max(45, Math.min(140, Math.ceil(lagMin / 5) * 5 + 15));
  } else if (moonEvent && crescentType === 'morning') {
    const lagMin = (sunEvent.getTime() - moonEvent.getTime()) / 60000;
    const minStart = -Math.max(45, Math.min(140, Math.ceil(lagMin / 5) * 5 + 15));
    for (let m = minStart; m <= 120; m += 5) {
      const t = new Date(sunEvent.getTime() + m * 60000);
      const geom = computeCelestialGeometry(t, observer, atmosphere);
      samples.push({
        time: t,
        offsetFromSunEventMin: m,
        sun: geom.sun,
        moon: geom.moon,
        brightLimbAngleRad: geom.brightLimbAngleRad,
        illuminationFraction: geom.illuminationFraction,
      });
    }
    return samples;
  }

  for (let m = startOffsetMin; m <= endOffsetMin; m += 5) {
    const t = new Date(sunEvent.getTime() + m * 60000);
    const geom = computeCelestialGeometry(t, observer, atmosphere);
    samples.push({
      time: t,
      offsetFromSunEventMin: m,
      sun: geom.sun,
      moon: geom.moon,
      brightLimbAngleRad: geom.brightLimbAngleRad,
      illuminationFraction: geom.illuminationFraction,
    });
  }

  return samples;
}

/**
 * Computes the exact subsolar point (geographic lat/lon where the Sun is at zenith) for a UTC timestamp.
 */
export function getSubsolarPoint(time: Date): { lat: number; lon: number } {
  const geoVec = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
  const eq = Astronomy.EquatorFromVector(geoVec);
  const gmstHours = Astronomy.SiderealTime(time);
  let lon = (eq.ra - gmstHours) * 15;
  lon = ((lon + 540) % 360) - 180;
  return { lat: eq.dec, lon };
}

