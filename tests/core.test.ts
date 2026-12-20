import { describe, expect, it } from 'vitest';
import { getHijriMonthConjunction } from '../src/core/hijri';
import { analyzeLocation, evaluateInstantCriteria } from '../src/core/criteria';
import { computeVisibilityGrid } from '../src/core/grid';
import { computeEffectiveSkyVisibility, computeSkyTransparency } from '../src/core/weather';
import { buildLaypersonGuide } from '../src/core/guide';
import {
  atmosphericRefractionDeg,
  computeCelestialGeometry,
  getSubsolarPoint,
} from '../src/core/ephemeris';
import * as Astronomy from 'astronomy-engine';

describe('Moonalizer Core Astronomy Engine', () => {
  it('computes Rajab 1448 geocentric conjunction matching mondsichtung.de reference (2026-12-09 00:51:51 UTC)', () => {
    const info = getHijriMonthConjunction(1448, 7);
    const refUtc = new Date('2026-12-09T00:51:51Z');
    const diffSeconds = Math.abs(info.conjunctionUtc.getTime() - refUtc.getTime()) / 1000;

    expect(info.name).toBe('Radschab');
    // VSOP87/ELP2000 matches JPL DE440 conjunction within < 60s
    expect(diffSeconds).toBeLessThan(60);
    expect(info.candidateDates[0]).toBe('2026-12-09');
    expect(info.candidateDates[1]).toBe('2026-12-10');
  });

  it('reproduces Odeh (2006) zones for Rajab 1448 Evening 1 (2026-12-09) across continents', () => {
    // Reference: rajab-mond-1448-map-1.svg
    // Berlin/Germany: Moonset before sunset (grey) or invisible
    const berlin = analyzeLocation('2026-12-09', { lat: 52.52, lon: 13.4 }, 'odeh');
    expect(['moonset-before-sunset', 'invisible']).toContain(berlin.evaluation.zone);

    // Mecca: Moon above horizon, not visible (white / invisible)
    const mecca = analyzeLocation('2026-12-09', { lat: 21.4225, lon: 39.8262 }, 'odeh');
    expect(mecca.evaluation.zone).toBe('invisible');

    // Cape Town (South Africa): Orange (Zone C — optical aid only)
    const capeTown = analyzeLocation('2026-12-09', { lat: -33.9249, lon: 18.4241 }, 'odeh');
    expect(capeTown.evaluation.zone).toBe('C');

    // Lima (Peru) / Brasilia: Yellow (Zone B — naked eye under perfect conditions)
    const lima = analyzeLocation('2026-12-09', { lat: -12.0464, lon: -77.0428 }, 'odeh');
    expect(lima.evaluation.zone).toBe('B');

    // South Pacific west of Peru (-15, -140): Green (Zone A — easily visible)
    const pacific = analyzeLocation('2026-12-09', { lat: -15.0, lon: -140.0 }, 'odeh');
    expect(pacific.evaluation.zone).toBe('A');
  });

  it('reproduces Odeh (2006) zones for Rajab 1448 Evening 2 (2026-12-10)', () => {
    // Reference: rajab-mond-1448-map-2.svg
    // Mecca, Istanbul, Cairo, New York: Green (Zone A)
    const mecca = analyzeLocation('2026-12-10', { lat: 21.4225, lon: 39.8262 }, 'odeh');
    expect(mecca.evaluation.zone).toBe('A');

    const cairo = analyzeLocation('2026-12-10', { lat: 30.0444, lon: 31.2357 }, 'odeh');
    expect(cairo.evaluation.zone).toBe('A');

    // Cologne/Germany: Yellow or Orange band (B or C)
    const cologne = analyzeLocation('2026-12-10', { lat: 50.9375, lon: 6.9603 }, 'odeh');
    expect(['B', 'C']).toContain(cologne.evaluation.zone);
  });

  it('computes physically sane Yallop, SAAO, and Diyanet values with positive crescent width W in arcminutes', () => {
    const mecca = analyzeLocation('2026-12-10', { lat: 21.4225, lon: 39.8262 }, 'yallop');
    const geom = mecca.ephemeris.atBestTime!;
    expect(geom).not.toBeNull();
    // Crescent width W' should be realistic (~0.2..2.0 arcmin), NOT 0.0003 like the 2014 bug!
    expect(geom.crescentWidthArcmin).toBeGreaterThan(0.15);
    expect(geom.crescentWidthArcmin).toBeLessThan(3.0);
    expect(geom.semiDiameterArcmin).toBeGreaterThan(14.5);
    expect(geom.semiDiameterArcmin).toBeLessThan(17.0);
    expect(mecca.allCriteria.yallop.zone).toBe('A');
    expect(mecca.allCriteria.saao.zone).toBe('A');
    expect(mecca.allCriteria.diyanet.zone).toBe('A');
  });

  it('computes global visibility grid swiftly', () => {
    const grid = computeVisibilityGrid({
      dateStr: '2026-12-09',
      criterion: 'odeh',
      crescentType: 'evening',
      latStep: 5,
      lonStep: 5,
    });
    expect(grid.rows).toBe(25);
    expect(grid.cols).toBe(73);
    expect(grid.zoneIndices.length).toBe(25 * 73);
    expect(grid.computeMs).toBeLessThan(5000);
  });

  it('penalizes low horizon clouds more heavily than high cirrus and builds actionable layperson guide', () => {
    const clear = computeSkyTransparency({
      cloudLow: 0,
      cloudMid: 0,
      cloudHigh: 20,
      cloudTotal: 20,
      visibilityMeters: 25000,
      aod: 0.1,
    });
    const lowOvercast = computeSkyTransparency({
      cloudLow: 90,
      cloudMid: 0,
      cloudHigh: 0,
      cloudTotal: 90,
      visibilityMeters: 8000,
      aod: 0.5,
    });
    expect(clear.score).toBeGreaterThan(0.8);
    expect(lowOvercast.score).toBeLessThan(0.25);

    const mecca = analyzeLocation('2026-12-10', { lat: 21.4225, lon: 39.8262, name: 'Mekka' }, 'odeh');
    const guide = buildLaypersonGuide(mecca, null);
    expect(guide.combinedProbabilityPct).toBeGreaterThan(80);
    expect(guide.timeWindowDe).toBeTruthy();
    expect(guide.handRuleDe).toContain('Horizont');
  });

  it('keeps apparent solar altitude strictly smooth with zero jump across sunset and -5 deg depression', () => {
    // At true altitude -0.57°, standard refraction should lift body to ~0° apparent horizon
    const horRefr = atmosphericRefractionDeg(-0.57);
    expect(horRefr).toBeGreaterThan(0.5);
    expect(horRefr).toBeLessThan(0.65);

    const loc = { lat: 49.415, lon: 7.464, elevationMeters: 250 };
    const analysis = analyzeLocation('2026-12-10', loc, 'odeh');
    const sunset = analysis.ephemeris.sunsetOrSunrise!;
    const observer = new Astronomy.Observer(loc.lat, loc.lon, loc.elevationMeters);

    let prevAppAlt: number | null = null;
    for (let m = -15; m <= 60; m++) {
      const t = new Date(sunset.getTime() + m * 60000);
      const geom = computeCelestialGeometry(t, observer);
      if (prevAppAlt !== null) {
        const step = prevAppAlt - geom.sun.apparentAltitude;
        // Must decrease smoothly every minute, never jump > 0.35°/min
        expect(step).toBeGreaterThan(0);
        expect(step).toBeLessThan(0.35);
      }
      prevAppAlt = geom.sun.apparentAltitude;
    }
  });

  it('places the subsolar terminator right on Mecca at local sunset', () => {
    const mecca = { lat: 21.4225, lon: 39.8262, elevationMeters: 0 };
    const analysis = analyzeLocation('2026-12-10', mecca, 'diyanet');
    const sunset = analysis.ephemeris.sunsetOrSunrise!;
    const sub = getSubsolarPoint(sunset);

    const d2r = Math.PI / 180;
    const sinAlt =
      Math.sin(mecca.lat * d2r) * Math.sin(sub.lat * d2r) +
      Math.cos(mecca.lat * d2r) *
        Math.cos(sub.lat * d2r) *
        Math.cos((mecca.lon - sub.lon) * d2r);
    const altDeg = Math.asin(sinAlt) * (180 / Math.PI);
    // At sunset, geometric sun center is ~-0.83° (refraction + solar radius)
    expect(altDeg).toBeGreaterThan(-1.5);
    expect(altDeg).toBeLessThan(0.5);
  });

  it('flags pre-sunset daylight and below-horizon blockers in live instant criteria HUD', () => {
    const mecca = { lat: 21.4225, lon: 39.8262, elevationMeters: 277 };
    const analysis = analyzeLocation('2026-12-10', mecca, 'odeh');
    const sunset = analysis.ephemeris.sunsetOrSunrise!;
    const observer = new Astronomy.Observer(mecca.lat, mecca.lon, mecca.elevationMeters);

    // 10 minutes BEFORE sunset: Sun is still up -> must report daytime blocker
    const preGeom = computeCelestialGeometry(new Date(sunset.getTime() - 10 * 60000), observer);
    const preHud = evaluateInstantCriteria(preGeom, analysis.ephemeris);
    expect(preHud.blocked).toBe(true);
    expect(preHud.headlineDe).toContain('Sonne noch oben');
    expect(preHud.rows.every((r) => r.statusDe === 'Taghimmel')).toBe(true);

    // At Best Time (~28 min after sunset): twilight active -> unblocked with Odeh A
    const bestGeom = computeCelestialGeometry(analysis.ephemeris.bestTime!, observer);
    const bestHud = evaluateInstantCriteria(bestGeom, analysis.ephemeris);
    expect(bestHud.blocked).toBe(false);
    expect(bestHud.rows.find((r) => r.id === 'odeh')?.statusDe).toBe('Bloßes Auge');
  });

  it('keeps bright high gibbous/full Moon visibility high despite light horizon haze while still blocking solid overcast', () => {
    const moderateHaze = computeSkyTransparency({
      cloudLow: 25,
      cloudMid: 30,
      cloudHigh: 60,
      cloudTotal: 60,
      visibilityMeters: 11000,
      aod: 0.35,
    });
    const mockWeather = {
      source: 'open-meteo-forecast' as const,
      timeIso: '2026-12-19T18:00:00Z',
      elevationMeters: 644,
      temperatureC: 8,
      pressureHpa: 1018,
      cloudCoverTotalPct: 60,
      cloudCoverLowPct: 25,
      cloudCoverMidPct: 30,
      cloudCoverHighPct: 60,
      visibilityMeters: 11000,
      relativeHumidityPct: 72,
      aerosolOpticalDepth: 0.35,
      skyTransparencyScore: moderateHaze.score,
      summaryDe: moderateHaze.summaryDe,
    };

    // Thin 2% crescent at +3° altitude feels full horizon haze penalty
    const thinCrescentSky = computeEffectiveSkyVisibility(mockWeather, 3, 0.02);
    expect(thinCrescentSky).toBeLessThan(0.55);

    // Bright 75% gibbous Moon at +54.5° altitude easily pierces ground mist & cirrus
    const highGibbousSky = computeEffectiveSkyVisibility(mockWeather, 54.5, 0.75);
    expect(highGibbousSky).toBeGreaterThan(0.8);

    // Solid 98% low overcast still blocks even a bright high Moon
    const solidOvercast = computeEffectiveSkyVisibility(
      {
        ...mockWeather,
        cloudCoverTotalPct: 98,
        cloudCoverLowPct: 95,
        cloudCoverMidPct: 90,
        skyTransparencyScore: 0.12,
      },
      54.5,
      0.75,
    );
    expect(solidOvercast).toBeLessThan(0.32);
  });
});
