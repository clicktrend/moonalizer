import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import * as Astronomy from 'astronomy-engine';
import {
  AtmosphericConditions,
  ObserverLocation,
  SightingAnalysis,
  WeatherForecast,
} from '../core/types';
import { computeCelestialGeometry, findNearbyPlanets } from '../core/ephemeris';
import { formatLocalTime } from '../core/guide';
import { addUtcDays, HijriMonthInfo } from '../core/hijri';
import {
  evaluateLocalizedInstantCriteria,
  formatFullDate,
  formatShortDayMonth,
  localizeCompass,
  useI18n,
} from '../i18n';
import { CLOUD_UI_STRINGS, LIVE_FILTER_STRINGS, LIVE_STRINGS } from '../i18n/liveStrings';
import {
  BinocularsIcon,
  ChecklistIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CloudIcon,
  GridIcon,
  HorizonIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  StarIcon,
  TargetIcon,
  VideoIcon,
} from './Icons';

interface HorizonSkyViewProps {
  analysis: SightingAnalysis;
  location: ObserverLocation;
  atmosphere?: AtmosphericConditions;
  weather: WeatherForecast | null;
  isVisible: boolean;
  cesiumViewer: Cesium.Viewer | null;
  horizonCenterAzDeg: number;
  onScrubTimeChange: (time: Date | null) => void;
  onBackToGlobe: () => void;
  nearbyFeedCount: number;
  livePipOpen: boolean;
  onToggleLivePip: () => void;
  liveClockMode: boolean;
  cameraFacingAzDeg?: number;
  onEnableLiveNow: () => void;
  onExitLiveClock: () => void;
  hijriYear: number;
  hijriMonth: number;
  hijriInfo: HijriMonthInfo;
  dateStr: string;
  onHijriChange: (year: number, month: number) => void;
  onDateChange: (dateStr: string, preserveLiveMode?: boolean) => void;
}

const DEG2RAD = Math.PI / 180;
const DEFAULT_HORIZON_PITCH_DEG = 5;
const MIN_LOOK_PITCH_DEG = -12;
const MAX_LOOK_PITCH_DEG = 72;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getLocalDayMinute(date: Date, lonDeg: number): number {
  const tzHours = Math.round(lonDeg / 15);
  const shifted = new Date(date.getTime() + tzHours * 3600 * 1000);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

function localDayMinuteToDate(dateStr: string, dayMin: number, lonDeg: number): Date {
  const tzHours = Math.round(lonDeg / 15);
  const utcMidnightMs = Date.parse(`${dateStr}T00:00:00Z`);
  return new Date(utcMidnightMs - tzHours * 3600 * 1000 + dayMin * 60000);
}

function shortestAngleDeltaDeg(fromDeg: number, toDeg: number): number {
  let d = ((toDeg - fromDeg + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

interface SkyCloudCluster {
  layer: 'low' | 'mid' | 'high';
  azDeg: number;
  altDeg: number;
  widthDeg: number;
  heightDeg: number;
  threshold: number; // Appears when layer coverage % exceeds this threshold (0..98)
  lobes: { dx: number; dy: number; rx: number; ry: number; weight: number }[];
}

function hashSeed(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Deterministic 360° background starfield for nautical & astronomical twilight/night sky
const BACKGROUND_STARS: readonly { azDeg: number; altDeg: number; radius: number; alpha: number }[] =
  Array.from({ length: 220 }, (_, i) => ({
    azDeg: hashSeed(i * 13.7 + 1.1) * 360,
    altDeg: 4 + Math.pow(hashSeed(i * 29.3 + 4.7), 1.25) * 74,
    radius: 0.65 + hashSeed(i * 41.9 + 2.3) * 1.1,
    alpha: 0.3 + hashSeed(i * 53.1 + 7.9) * 0.6,
  }));

/**
 * Simulates realistic solar twilight & night darkening of BOTH the sky dome and the 3D terrain below
 * the horizon as the Sun descends from golden hour (+5°) through civil (-6°), nautical (-12°),
 * and astronomical night (-18°), including directional sunset afterglow and emerging night stars.
 */
function drawTwilightAndNightAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: (azDeg: number, altDeg: number) => { x: number; y: number } | null,
  pxPerDeg: number,
  viewAzDeg: number,
  sunAzDeg: number,
  sunAltDeg: number,
  redLight: boolean,
) {
  // Broad daylight: leave Cesium's crisp blue sky & sunlit terrain completely untouched
  if (sunAltDeg >= 6 && !redLight) return;

  // Trace exact 0° horizon polyline across viewport so sky & terrain darken independently
  const horizonPts: { x: number; y: number }[] = [];
  for (let dAz = -72; dAz <= 72; dAz += 4) {
    const p = project(viewAzDeg + dAz, -0.05);
    if (p) horizonPts.push(p);
  }
  horizonPts.sort((a, b) => a.x - b.x);
  const hasHorizon = horizonPts.length >= 2;
  const avgHorizY = hasHorizon
    ? horizonPts.reduce((sum, p) => sum + p.y, 0) / horizonPts.length
    : h * 1.15;
  const minHorizY = hasHorizon ? Math.min(...horizonPts.map((p) => p.y)) : h;

  // Piecewise solar darkness curves (0 = midday, 1 = full astronomical night)
  const skyDarkness =
    sunAltDeg >= 6
      ? 0
      : sunAltDeg >= 0
        ? ((6 - sunAltDeg) / 6) * 0.14
        : sunAltDeg >= -6
          ? 0.14 + (-sunAltDeg / 6) * 0.56 // 0.14 -> 0.70 (civil twilight)
          : sunAltDeg >= -12
            ? 0.7 + ((-6 - sunAltDeg) / 6) * 0.2 // 0.70 -> 0.90 (nautical twilight)
            : clamp(0.9 + ((-12 - sunAltDeg) / 6) * 0.05, 0.9, 0.95);

  const groundDarkness =
    sunAltDeg >= 4
      ? 0
      : sunAltDeg >= 0
        ? ((4 - sunAltDeg) / 4) * 0.22
        : sunAltDeg >= -6
          ? 0.22 + (-sunAltDeg / 6) * 0.42 // 0.22 -> 0.64
          : sunAltDeg >= -12
            ? 0.64 + ((-6 - sunAltDeg) / 6) * 0.19 // 0.64 -> 0.83
            : clamp(0.83 + ((-12 - sunAltDeg) / 6) * 0.06, 0.83, 0.89);

  // 1. SKY DARKENING + DIRECTIONAL TWILIGHT ARCH (strictly clipped above 0° horizon)
  if (skyDarkness > 0.01 || redLight) {
    ctx.save();
    if (hasHorizon) {
      ctx.beginPath();
      ctx.moveTo(-20, -20);
      ctx.lineTo(w + 20, -20);
      ctx.lineTo(w + 20, horizonPts[horizonPts.length - 1].y);
      for (let i = horizonPts.length - 1; i >= 0; i--) {
        ctx.lineTo(horizonPts[i].x, horizonPts[i].y);
      }
      ctx.lineTo(-20, horizonPts[0].y);
      ctx.closePath();
      ctx.clip();
    }

    // Vertical twilight/night sky gradient (zenith darkens fastest; horizon stays slightly brighter)
    const skyTopAlpha = redLight ? Math.max(0.55, skyDarkness) : skyDarkness;
    const skyMidAlpha = redLight ? Math.max(0.42, skyDarkness * 0.88) : skyDarkness * 0.86;
    const skyBotAlpha = redLight ? Math.max(0.32, skyDarkness * 0.72) : skyDarkness * 0.62;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(80, avgHorizY));
    if (redLight) {
      skyGrad.addColorStop(0, `rgba(14, 2, 2, ${skyTopAlpha.toFixed(3)})`);
      skyGrad.addColorStop(0.65, `rgba(24, 4, 4, ${skyMidAlpha.toFixed(3)})`);
      skyGrad.addColorStop(1, `rgba(38, 8, 6, ${skyBotAlpha.toFixed(3)})`);
    } else {
      // Deep observatory navy/indigo upper sky blending into twilight slate near the horizon
      const nightMix = clamp((-sunAltDeg - 3) / 10, 0, 1);
      const topR = Math.round(14 - nightMix * 10);
      const topG = Math.round(28 - nightMix * 21);
      const topB = Math.round(64 - nightMix * 48);
      const botR = Math.round(28 - nightMix * 21);
      const botG = Math.round(44 - nightMix * 32);
      const botB = Math.round(82 - nightMix * 56);
      skyGrad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, ${skyTopAlpha.toFixed(3)})`);
      skyGrad.addColorStop(0.62, `rgba(${topR + 4}, ${topG + 6}, ${topB + 10}, ${skyMidAlpha.toFixed(3)})`);
      skyGrad.addColorStop(1, `rgba(${botR}, ${botG}, ${botB}, ${skyBotAlpha.toFixed(3)})`);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, Math.max(h, avgHorizY + 20));

    // Directional solar sunset/dusk afterglow right along the horizon above the Sun's azimuth
    if (sunAltDeg <= 5 && sunAltDeg >= -14.5) {
      // Peaks around sunAlt = -2.5° (civil twilight), fades gracefully by -14°
      const duskBell =
        sunAltDeg >= -2.5
          ? clamp(1 - (sunAltDeg + 2.5) / 7.5, 0, 1)
          : clamp(1 - (-2.5 - sunAltDeg) / 12, 0, 1);

      const sunHorizonPt = project(sunAzDeg, 0);
      const dAzToSun = shortestAngleDeltaDeg(viewAzDeg, sunAzDeg);
      const glowCenterX = sunHorizonPt
        ? sunHorizonPt.x
        : w / 2 + dAzToSun * pxPerDeg;
      const glowCenterY = sunHorizonPt ? sunHorizonPt.y : minHorizY;

      // Only draw if Sun's azimuth is within ~95° of current viewing direction
      if (Math.abs(dAzToSun) < 98 && duskBell > 0.02) {
        const horizFade = clamp(1 - Math.abs(dAzToSun) / 98, 0, 1);
        const strength = duskBell * (0.35 + 0.65 * horizFade);
        const rx = Math.max(w * 0.52, 340);
        const ry = clamp((14 - clamp(-sunAltDeg, 0, 12) * 0.55) * pxPerDeg, 90, h * 0.48);

        ctx.save();
        ctx.translate(glowCenterX, glowCenterY);
        ctx.scale(1, ry / rx);
        const glowGrad = ctx.createRadialGradient(0, 0, rx * 0.02, 0, 0, rx);
        if (redLight) {
          glowGrad.addColorStop(0, `rgba(220, 62, 42, ${(strength * 0.42).toFixed(3)})`);
          glowGrad.addColorStop(0.5, `rgba(145, 32, 24, ${(strength * 0.18).toFixed(3)})`);
          glowGrad.addColorStop(1, 'rgba(120, 20, 16, 0)');
        } else {
          // Authentic golden-amber sunset core -> burnt peach/rose -> violet twilight fade
          glowGrad.addColorStop(0, `rgba(255, 168, 82, ${(strength * 0.56).toFixed(3)})`);
          glowGrad.addColorStop(0.32, `rgba(235, 114, 62, ${(strength * 0.34).toFixed(3)})`);
          glowGrad.addColorStop(0.68, `rgba(132, 68, 98, ${(strength * 0.14).toFixed(3)})`);
          glowGrad.addColorStop(1, 'rgba(40, 32, 68, 0)');
        }
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Subtle 360° world-locked stars emerging during nautical & astronomical twilight (sunAlt < -5°)
    if (sunAltDeg < -5) {
      const starVisibility = clamp((-5 - sunAltDeg) / 9, 0, 1);
      for (const st of BACKGROUND_STARS) {
        if (Math.abs(shortestAngleDeltaDeg(viewAzDeg, st.azDeg)) > 62) continue;
        const sp = project(st.azDeg, st.altDeg);
        if (!sp || sp.x < 4 || sp.x > w - 4 || sp.y < 4 || sp.y > avgHorizY - 10) continue;
        // Stars fade near the bright western dusk glow
        const altFade = clamp((st.altDeg - 4) / 14, 0.15, 1);
        const a = st.alpha * starVisibility * altFade * 0.85;
        if (a < 0.04) continue;
        ctx.fillStyle = redLight
          ? `rgba(255, 145, 130, ${a.toFixed(3)})`
          : `rgba(226, 238, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, st.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // 2. TERRAIN / HORIZON GROUND DARKENING (strictly clipped below 0° horizon)
  if (hasHorizon && (groundDarkness > 0.01 || redLight)) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20, horizonPts[0].y);
    for (let i = 0; i < horizonPts.length; i++) {
      ctx.lineTo(horizonPts[i].x, horizonPts[i].y);
    }
    ctx.lineTo(w + 20, horizonPts[horizonPts.length - 1].y);
    ctx.lineTo(w + 20, h + 20);
    ctx.lineTo(-20, h + 20);
    ctx.closePath();
    ctx.clip();

    const gAlpha = redLight ? Math.max(0.58, groundDarkness) : groundDarkness;
    const groundGrad = ctx.createLinearGradient(0, minHorizY, 0, h);
    if (redLight) {
      groundGrad.addColorStop(0, `rgba(18, 3, 3, ${(gAlpha * 0.92).toFixed(3)})`);
      groundGrad.addColorStop(1, `rgba(10, 2, 2, ${gAlpha.toFixed(3)})`);
    } else {
      groundGrad.addColorStop(0, `rgba(5, 9, 18, ${(gAlpha * 0.94).toFixed(3)})`);
      groundGrad.addColorStop(1, `rgba(3, 6, 12, ${gAlpha.toFixed(3)})`);
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, minHorizY - 12, w, h - minHorizY + 32);
    ctx.restore();
  }
}

/**
 * Generates deterministic 360° world-locked cloud clusters for a location & date
 * so clouds remain anchored in the sky when panning 360° around the observer.
 */
function generateSkyCloudField(seedBase: number): SkyCloudCluster[] {
  const clusters: SkyCloudCluster[] = [];
  const specs: {
    layer: 'low' | 'mid' | 'high';
    count: number;
    altMin: number;
    altMax: number;
    wMin: number;
    wMax: number;
    hMin: number;
    hMax: number;
  }[] = [
    { layer: 'high', count: 16, altMin: 18, altMax: 46, wMin: 18, wMax: 38, hMin: 1.4, hMax: 3.4 },
    { layer: 'mid', count: 18, altMin: 8, altMax: 23, wMin: 14, wMax: 28, hMin: 2.0, hMax: 4.5 },
    { layer: 'low', count: 22, altMin: 0.6, altMax: 9.5, wMin: 12, wMax: 26, hMin: 1.8, hMax: 4.2 },
  ];

  let idx = 1;
  for (const spec of specs) {
    for (let i = 0; i < spec.count; i++) {
      const s = seedBase + idx * 17.37;
      idx++;
      const azDeg = ((i / spec.count) * 360 + (hashSeed(s) - 0.5) * (360 / spec.count) * 0.85 + 360) % 360;
      const altDeg = spec.altMin + hashSeed(s + 1) * (spec.altMax - spec.altMin);
      const widthDeg = spec.wMin + hashSeed(s + 2) * (spec.wMax - spec.wMin);
      const heightDeg = spec.hMin + hashSeed(s + 3) * (spec.hMax - spec.hMin);
      // Evenly spread activation thresholds so 20% shows scattered clouds and 95% forms a continuous deck
      const threshold = ((i * 7 + Math.floor(hashSeed(s + 4) * 11)) % spec.count) / spec.count * 92;

      const lobeCount = spec.layer === 'high' ? 3 : 4;
      const lobes: SkyCloudCluster['lobes'] = [];
      for (let l = 0; l < lobeCount; l++) {
        const frac = (l / (lobeCount - 1) - 0.5) * 1.15;
        lobes.push({
          dx: frac + (hashSeed(s + 10 + l) - 0.5) * 0.22,
          dy: (hashSeed(s + 20 + l) - 0.5) * 0.35,
          rx: 0.42 + hashSeed(s + 30 + l) * 0.32,
          ry: 0.45 + hashSeed(s + 40 + l) * 0.35,
          weight: 0.68 + hashSeed(s + 50 + l) * 0.32,
        });
      }

      clusters.push({
        layer: spec.layer,
        azDeg,
        altDeg,
        widthDeg,
        heightDeg,
        threshold,
        lobes,
      });
    }
  }
  return clusters;
}

/**
 * Renders physically grounded Open-Meteo cloud decks (low/mid/high) & horizon haze/dust
 * strictly clipped above the 3D Earth horizon and shaded by live solar twilight angle.
 */
function drawWeatherAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: (azDeg: number, altDeg: number) => { x: number; y: number } | null,
  pxPerDeg: number,
  viewAzDeg: number,
  sunAzDeg: number,
  sunAltDeg: number,
  weather: WeatherForecast,
  cloudField: readonly SkyCloudCluster[],
  redLight: boolean,
) {
  const lowPct =
    weather.cloudCoverLowPct ??
    (weather.cloudCoverTotalPct !== null ? weather.cloudCoverTotalPct * 0.65 : 0);
  const midPct =
    weather.cloudCoverMidPct ??
    (weather.cloudCoverTotalPct !== null ? weather.cloudCoverTotalPct * 0.5 : 0);
  const highPct =
    weather.cloudCoverHighPct ??
    (weather.cloudCoverTotalPct !== null ? weather.cloudCoverTotalPct * 0.35 : 0);
  const visKm = weather.visibilityMeters !== null ? weather.visibilityMeters / 1000 : 25;
  const aod = weather.aerosolOpticalDepth ?? 0.12;

  const visHaze = visKm < 22 ? clamp((22 - visKm) / 20, 0, 1) : 0;
  const aodHaze = aod > 0.2 ? clamp((aod - 0.2) / 0.85, 0, 1) : 0;
  const lowMist = lowPct > 40 ? ((lowPct - 40) / 60) * 0.35 : 0;
  const hazeStrength = clamp(Math.max(visHaze * 0.72, aodHaze * 0.65) + lowMist, 0, 0.82);

  if (lowPct < 4 && midPct < 4 && highPct < 4 && hazeStrength < 0.05) return;

  // Trace exact 0° horizon polyline across viewport to clip sky strictly above terrain/sea
  const horizonPts: { x: number; y: number }[] = [];
  for (let dAz = -72; dAz <= 72; dAz += 4) {
    const p = project(viewAzDeg + dAz, -0.15);
    if (p) horizonPts.push(p);
  }
  if (horizonPts.length < 2) return;
  horizonPts.sort((a, b) => a.x - b.x);
  const minHorizY = Math.min(...horizonPts.map((p) => p.y));
  const maxHorizY = Math.max(...horizonPts.map((p) => p.y));

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-20, -20);
  ctx.lineTo(w + 20, -20);
  ctx.lineTo(w + 20, horizonPts[horizonPts.length - 1].y);
  for (let i = horizonPts.length - 1; i >= 0; i--) {
    ctx.lineTo(horizonPts[i].x, horizonPts[i].y);
  }
  ctx.lineTo(-20, horizonPts[0].y);
  ctx.closePath();
  ctx.clip();

  // Daylight / twilight / night color balance
  const dayFactor = clamp((sunAltDeg + 5) / 14, 0, 1);
  const twilightFactor = clamp(1 - Math.abs(sunAltDeg + 2.5) / 7.5, 0, 1);

  // 1. Atmospheric Horizon Haze / Saharan Dust Veil (0°..+10° above horizon)
  if (hazeStrength > 0.04) {
    const hazeHeightPx = clamp((7 + hazeStrength * 8) * pxPerDeg, 60, h * 0.45);
    const baseY = maxHorizY;
    const topY = Math.max(0, minHorizY - hazeHeightPx);
    const hazeGrad = ctx.createLinearGradient(0, baseY, 0, topY);
    if (redLight) {
      hazeGrad.addColorStop(0, `rgba(110, 26, 20, ${(hazeStrength * 0.58).toFixed(3)})`);
      hazeGrad.addColorStop(0.55, `rgba(80, 18, 14, ${(hazeStrength * 0.25).toFixed(3)})`);
      hazeGrad.addColorStop(1, 'rgba(60, 12, 10, 0)');
    } else {
      const r = Math.round(62 + dayFactor * 135 + twilightFactor * 52 + aodHaze * 38);
      const g = Math.round(74 + dayFactor * 128 + twilightFactor * 22 + aodHaze * 18);
      const b = Math.round(98 + dayFactor * 120 - twilightFactor * 20 - aodHaze * 28);
      hazeGrad.addColorStop(0, `rgba(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)}, ${(hazeStrength * 0.62).toFixed(3)})`);
      hazeGrad.addColorStop(0.55, `rgba(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)}, ${(hazeStrength * 0.26).toFixed(3)})`);
      hazeGrad.addColorStop(1, `rgba(${clamp(r, 0, 255)}, ${clamp(g, 0, 255)}, ${clamp(b, 0, 255)}, 0)`);
    }
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, topY, w, baseY - topY + 20);
  }

  // 2. Soft Overcast Stratus Base Sheet when low+mid coverage is heavy (> 65%)
  const deckPct = Math.max(lowPct, midPct * 0.85);
  if (deckPct > 65) {
    const deckAlpha = clamp(((deckPct - 65) / 35) * 0.34, 0, 0.34);
    const sheetH = clamp(16 * pxPerDeg, 120, h * 0.6);
    const sheetTop = Math.max(0, minHorizY - sheetH);
    const deckGrad = ctx.createLinearGradient(0, maxHorizY, 0, sheetTop);
    if (redLight) {
      deckGrad.addColorStop(0, `rgba(74, 18, 15, ${deckAlpha.toFixed(3)})`);
      deckGrad.addColorStop(1, 'rgba(42, 10, 8, 0)');
    } else {
      const dr = Math.round(28 + dayFactor * 112 + twilightFactor * 26);
      const dg = Math.round(35 + dayFactor * 114 + twilightFactor * 12);
      const db = Math.round(48 + dayFactor * 114 - twilightFactor * 6);
      deckGrad.addColorStop(0, `rgba(${dr}, ${dg}, ${db}, ${deckAlpha.toFixed(3)})`);
      deckGrad.addColorStop(0.7, `rgba(${dr}, ${dg}, ${db}, ${(deckAlpha * 0.55).toFixed(3)})`);
      deckGrad.addColorStop(1, `rgba(${dr}, ${dg}, ${db}, 0)`);
    }
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, sheetTop, w, maxHorizY - sheetTop + 16);
  }

  // 3. World-Locked Multi-Layer Cloud Clusters (high -> mid -> low painter's order)
  for (const c of cloudField) {
    const cov = c.layer === 'low' ? lowPct : c.layer === 'mid' ? midPct : highPct;
    if (cov <= c.threshold) continue;

    // Quick azimuth cull before projecting
    const dView = Math.abs(shortestAngleDeltaDeg(viewAzDeg, c.azDeg));
    if (dView > 70) continue;

    const pt = project(c.azDeg, c.altDeg);
    if (!pt || pt.x < -280 || pt.x > w + 280 || pt.y < -180 || pt.y > h + 120) continue;

    const excess = clamp((cov - c.threshold) / Math.max(18, 100 - c.threshold), 0.18, 1);
    const sunProx = clamp(1 - Math.abs(shortestAngleDeltaDeg(sunAzDeg, c.azDeg)) / 65, 0, 1);
    const warmTint = twilightFactor * (0.45 + 0.55 * sunProx);

    // Base alpha per layer: cirrus is delicate, low stratus near horizon is denser
    const layerOpacity =
      c.layer === 'low'
        ? (0.28 + excess * 0.44)
        : c.layer === 'mid'
          ? (0.22 + excess * 0.34)
          : (0.14 + excess * 0.24);

    let r: number;
    let g: number;
    let b: number;
    if (redLight) {
      r = Math.round(62 + (c.layer === 'high' ? 42 : c.layer === 'mid' ? 28 : 16) * (0.4 + dayFactor * 0.6));
      g = Math.round(16 + (c.layer === 'high' ? 10 : 6));
      b = Math.round(14 + (c.layer === 'high' ? 8 : 4));
    } else if (c.layer === 'high') {
      // High cirrus catches warm gold/rose dusk light longest
      r = Math.round(78 + dayFactor * 158 + warmTint * 74);
      g = Math.round(88 + dayFactor * 150 + warmTint * 34);
      b = Math.round(112 + dayFactor * 136 - warmTint * 18);
    } else if (c.layer === 'mid') {
      r = Math.round(46 + dayFactor * 154 + warmTint * 68);
      g = Math.round(54 + dayFactor * 150 + warmTint * 24);
      b = Math.round(74 + dayFactor * 140 - warmTint * 22);
    } else {
      // Low horizon clouds: darker underside silhouettes at twilight, fuller grey-white by day
      r = Math.round(28 + dayFactor * 136 + warmTint * 42);
      g = Math.round(34 + dayFactor * 134 + warmTint * 14);
      b = Math.round(48 + dayFactor * 126 - warmTint * 16);
    }

    r = clamp(r, 0, 255);
    g = clamp(g, 0, 255);
    b = clamp(b, 0, 255);

    const wPx = c.widthDeg * pxPerDeg * (0.85 + excess * 0.35);
    const hPx = c.heightDeg * pxPerDeg * (0.85 + excess * 0.25);

    for (const lobe of c.lobes) {
      const lx = pt.x + lobe.dx * wPx * 0.52;
      const ly = pt.y + lobe.dy * hPx * 0.55;
      const rx = Math.max(18, wPx * lobe.rx * 0.55);
      const ry = Math.max(6, hPx * lobe.ry * 0.55);
      const alpha = clamp(layerOpacity * lobe.weight, 0.05, 0.78);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Draws an astronomically accurate lunar crescent rotated to brightLimbAngleRad.
 * brightLimbAngleRad = 0 means bright limb faces UP (zenith), PI = DOWN (boat crescent), +PI/2 = RIGHT.
 */
function drawCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  illuminationFraction: number,
  brightLimbAngleRad: number,
  redLight: boolean,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const canvasSunAngle = brightLimbAngleRad - Math.PI / 2;
  ctx.rotate(canvasSunAngle);

  // Subtle earthshine disk
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = redLight ? 'rgba(255, 110, 90, 0.14)' : 'rgba(200, 218, 244, 0.16)';
  ctx.fill();

  const k = clamp(illuminationFraction, 0.002, 0.998);
  const termRx = Math.abs(2 * k - 1) * radius;

  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  if (k < 0.5) {
    ctx.ellipse(0, 0, termRx, radius, 0, Math.PI / 2, -Math.PI / 2, true);
  } else {
    ctx.ellipse(0, 0, termRx, radius, 0, Math.PI / 2, -Math.PI / 2, false);
  }
  ctx.closePath();

  const moonColor = redLight ? '#ff9d8f' : '#fff9e6';
  ctx.shadowColor = redLight ? 'rgba(255, 80, 60, 0.75)' : 'rgba(255, 244, 210, 0.92)';
  ctx.shadowBlur = Math.max(5, radius * 0.5);
  ctx.fillStyle = moonColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Projects an observer-local (azimuthDeg, altitudeDeg) celestial direction into exact
 * screen pixel coordinates inside the live Cesium 3D viewport.
 */
function makeCesiumProjector(viewer: Cesium.Viewer) {
  const camPos = viewer.camera.positionWC;
  const camDir = viewer.camera.directionWC;
  const enuToFixed = Cesium.Transforms.eastNorthUpToFixedFrame(camPos);
  const rotMat = Cesium.Matrix4.getMatrix3(enuToFixed, new Cesium.Matrix3());
  const localDir = new Cesium.Cartesian3();
  const worldDir = new Cesium.Cartesian3();
  const worldPt = new Cesium.Cartesian3();
  const winOut = new Cesium.Cartesian2();
  const FAR_DIST = 1e11;

  // Estimate pixels per degree near screen center for accurate angular reticles (e.g. 5° binoculars)
  const canvas = viewer.scene.canvas;
  const wCss = canvas.clientWidth || 1;
  const hCss = canvas.clientHeight || 1;
  const frustum = viewer.camera.frustum as Cesium.PerspectiveFrustum;
  const fovRad = frustum.fov ?? Math.PI / 3;
  const maxDim = Math.max(wCss, hCss);
  const focalPx = maxDim / (2 * Math.tan(fovRad / 2));
  const pxPerDeg = focalPx * DEG2RAD;

  const project = (azDeg: number, altDeg: number): { x: number; y: number } | null => {
    const az = azDeg * DEG2RAD;
    const alt = altDeg * DEG2RAD;
    const cosAlt = Math.cos(alt);
    localDir.x = cosAlt * Math.sin(az); // East
    localDir.y = cosAlt * Math.cos(az); // North
    localDir.z = Math.sin(alt); // Up

    Cesium.Matrix3.multiplyByVector(rotMat, localDir, worldDir);
    // Discard points behind the camera hemisphere
    if (Cesium.Cartesian3.dot(worldDir, camDir) <= 0.08) {
      return null;
    }

    Cesium.Cartesian3.multiplyByScalar(worldDir, FAR_DIST, worldPt);
    Cesium.Cartesian3.add(camPos, worldPt, worldPt);

    const win = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, worldPt, winOut);
    if (!win || !Number.isFinite(win.x) || !Number.isFinite(win.y)) {
      return null;
    }
    return { x: win.x, y: win.y };
  };

  return { project, pxPerDeg };
}

export function HorizonSkyView({
  analysis,
  location,
  atmosphere,
  weather,
  isVisible,
  cesiumViewer,
  horizonCenterAzDeg,
  onScrubTimeChange,
  onBackToGlobe,
  nearbyFeedCount,
  livePipOpen,
  onToggleLivePip,
  liveClockMode,
  cameraFacingAzDeg,
  onEnableLiveNow,
  onExitLiveClock,
  hijriYear,
  hijriMonth,
  hijriInfo,
  dateStr,
  onHijriChange,
  onDateChange,
}: HorizonSkyViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { locale, dir, t } = useI18n();
  const liveT = LIVE_STRINGS[locale];
  const filterT = LIVE_FILTER_STRINGS[locale];
  const cloudT = CLOUD_UI_STRINGS[locale];
  const { ephemeris, nearbyPlanets, trajectory } = analysis;

  const minOffset = trajectory.length ? trajectory[0].offsetFromSunEventMin : -120;
  const maxOffset = trajectory.length
    ? trajectory[trajectory.length - 1].offsetFromSunEventMin
    : 75;

  const bestOffsetMin = useMemo(() => {
    if (!ephemeris.sunsetOrSunrise || !ephemeris.bestTime) return 15;
    return Math.round(
      (ephemeris.bestTime.getTime() - ephemeris.sunsetOrSunrise.getTime()) / 60000,
    );
  }, [ephemeris.sunsetOrSunrise, ephemeris.bestTime]);

  // Dual time mode: fine twilight sighting window (-20..+75m) OR free 24h / real-time Live sky!
  const [scrubberMode, setScrubberMode] = useState<'twilight' | 'day24h'>(
    liveClockMode ? 'day24h' : 'twilight',
  );
  const [offsetMin, setOffsetMin] = useState<number>(0);
  const [day24hMin, setDay24hMin] = useState<number>(() =>
    getLocalDayMinute(new Date(), location.lon),
  );
  const [isRealtimeTicking, setIsRealtimeTicking] = useState<boolean>(liveClockMode);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [showClouds, setShowClouds] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showBinoculars, setShowBinoculars] = useState(true);
  const [showCriteriaHud, setShowCriteriaHud] = useState(true);

  // Deterministic 360° cloud field seeded per location & date
  const skyCloudField = useMemo(() => {
    const dateSeed = ephemeris.dateStr.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
    const seed = location.lat * 19.3 + location.lon * 7.1 + (dateSeed % 997);
    return generateSkyCloudField(seed);
  }, [location.lat, location.lon, ephemeris.dateStr]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [isDraggingLook, setIsDraggingLook] = useState(false);
  const [isPannedAway, setIsPannedAway] = useState(false);
  const [moonHovered, setMoonHovered] = useState(false);
  const [moonLoupePinned, setMoonLoupePinned] = useState(false);

  const pxPerDegRef = useRef<number>(12);
  const moonHitRef = useRef<{ x: number; y: number; r: number } | null>(null);
  const recenterRafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startHeadingDeg: number;
    startPitchDeg: number;
  } | null>(null);

  // Stop any recenter animation on unmount
  useEffect(() => {
    return () => {
      if (recenterRafRef.current !== null) {
        window.cancelAnimationFrame(recenterRafRef.current);
      }
    };
  }, []);

  // Sync internal scrubber mode when parent toggles liveClockMode (e.g. clicking a Live Pin or PiP Sync)
  useEffect(() => {
    if (liveClockMode) {
      const now = Date.now();
      setNowMs(now);
      setScrubberMode('day24h');
      setDay24hMin(getLocalDayMinute(new Date(now), location.lon));
      setIsRealtimeTicking(true);
      setIsPlaying(false);
    } else {
      setScrubberMode('twilight');
      setIsRealtimeTicking(false);
    }
  }, [liveClockMode, location.lon]);

  // Real-time 5s clock tick while synced to LIVE Now
  useEffect(() => {
    if (!isVisible || scrubberMode !== 'day24h' || !isRealtimeTicking) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setDay24hMin(getLocalDayMinute(new Date(now), location.lon));
    }, 5000);
    return () => window.clearInterval(id);
  }, [isVisible, scrubberMode, isRealtimeTicking, location.lon]);

  // Reset scrubber & look-around state when location, date, or view opens
  useEffect(() => {
    setOffsetMin(clamp(0, minOffset, maxOffset));
    setIsPlaying(false);
    setIsPannedAway(false);
    setIsDraggingLook(false);
    setMoonHovered(false);
    setMoonLoupePinned(false);
    dragRef.current = null;
    if (recenterRafRef.current !== null) {
      window.cancelAnimationFrame(recenterRafRef.current);
      recenterRafRef.current = null;
    }
  }, [minOffset, maxOffset, ephemeris.dateStr, location.lat, location.lon, isVisible]);

  const applyObserverLook = useCallback(
    (headingDeg: number, pitchDeg: number) => {
      if (!cesiumViewer || cesiumViewer.isDestroyed()) return;
      const groundHeight = Math.max(450, (location.elevationMeters ?? 0) + 400);
      const normHeading = ((headingDeg % 360) + 360) % 360;
      const clampedPitch = clamp(pitchDeg, MIN_LOOK_PITCH_DEG, MAX_LOOK_PITCH_DEG);
      cesiumViewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(location.lon, location.lat, groundHeight),
        orientation: {
          heading: Cesium.Math.toRadians(normHeading),
          pitch: Cesium.Math.toRadians(clampedPitch),
          roll: 0,
        },
      });
      const moved =
        Math.abs(shortestAngleDeltaDeg(horizonCenterAzDeg, normHeading)) > 1.5 ||
        Math.abs(clampedPitch - DEFAULT_HORIZON_PITCH_DEG) > 1.5;
      setIsPannedAway(moved);
    },
    [cesiumViewer, location.lat, location.lon, location.elevationMeters, horizonCenterAzDeg],
  );

  const recenterLook = useCallback(() => {
    if (!cesiumViewer || cesiumViewer.isDestroyed()) return;
    if (recenterRafRef.current !== null) {
      window.cancelAnimationFrame(recenterRafRef.current);
      recenterRafRef.current = null;
    }
    const startHeading = ((Cesium.Math.toDegrees(cesiumViewer.camera.heading) % 360) + 360) % 360;
    const startPitch = Cesium.Math.toDegrees(cesiumViewer.camera.pitch);
    const deltaHeading = shortestAngleDeltaDeg(startHeading, horizonCenterAzDeg);
    const deltaPitch = DEFAULT_HORIZON_PITCH_DEG - startPitch;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || (Math.abs(deltaHeading) < 0.5 && Math.abs(deltaPitch) < 0.5)) {
      applyObserverLook(horizonCenterAzDeg, DEFAULT_HORIZON_PITCH_DEG);
      setIsPannedAway(false);
      return;
    }

    const durationMs = 420;
    const t0 = performance.now();
    const tick = (now: number) => {
      const progress = clamp((now - t0) / durationMs, 0, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      applyObserverLook(startHeading + deltaHeading * ease, startPitch + deltaPitch * ease);
      if (progress < 1) {
        recenterRafRef.current = window.requestAnimationFrame(tick);
      } else {
        recenterRafRef.current = null;
        setIsPannedAway(false);
      }
    };
    recenterRafRef.current = window.requestAnimationFrame(tick);
  }, [cesiumViewer, horizonCenterAzDeg, applyObserverLook]);

  const handleCanvasPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!isVisible || !cesiumViewer || cesiumViewer.isDestroyed()) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (recenterRafRef.current !== null) {
        window.cancelAnimationFrame(recenterRafRef.current);
        recenterRafRef.current = null;
      }
      const startHeadingDeg =
        ((Cesium.Math.toDegrees(cesiumViewer.camera.heading) % 360) + 360) % 360;
      const startPitchDeg = Cesium.Math.toDegrees(cesiumViewer.camera.pitch);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startHeadingDeg,
        startPitchDeg,
      };
      setIsDraggingLook(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [isVisible, cesiumViewer],
  );

  const isPointerNearMoon = useCallback((e: ReactPointerEvent<HTMLCanvasElement>): boolean => {
    const hit = moonHitRef.current;
    if (!hit) return false;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - hit.x;
    const dy = y - hit.y;
    return dx * dx + dy * dy <= hit.r * hit.r;
  }, []);

  const handleCanvasPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) {
        if (e.pointerType !== 'touch') {
          const near = isPointerNearMoon(e);
          setMoonHovered((prev) => (prev === near ? prev : near));
        }
        return;
      }
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const pxPerDeg = Math.max(4, pxPerDegRef.current);
      // Natural sky-drag: dragging left pans view right (increasing azimuth), dragging down tilts view up
      const nextHeading = drag.startHeadingDeg - dx / pxPerDeg;
      const nextPitch = drag.startPitchDeg + dy / pxPerDeg;
      applyObserverLook(nextHeading, nextPitch);
    },
    [applyObserverLook, isPointerNearMoon],
  );

  const handleCanvasPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (drag?.pointerId === e.pointerId) {
        const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
        dragRef.current = null;
        setIsDraggingLook(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        // Short click/tap (not a sky drag): toggle Moon optics loupe when tapping Moon, dismiss when tapping empty sky
        if (moved < 6) {
          if (isPointerNearMoon(e)) {
            setMoonLoupePinned((prev) => !prev);
          } else {
            setMoonLoupePinned(false);
          }
        }
      }
    },
    [isPointerNearMoon],
  );

  const handleCanvasPointerLeave = useCallback(() => {
    setMoonHovered(false);
  }, []);

  // Playback loop (1m steps in twilight sighting window, 5m steps in free 24h mode)
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      if (scrubberMode === 'day24h') {
        setIsRealtimeTicking(false);
        setDay24hMin((prev) => (prev + 5) % 1440);
      } else {
        setOffsetMin((prev) => {
          if (prev >= maxOffset) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [isPlaying, maxOffset, scrubberMode]);

  // Compute exact live sky geometry at the active time (twilight offset OR free 24h / real-time Now)
  const liveGeom = useMemo(() => {
    let targetTime: Date | null = null;
    if (scrubberMode === 'day24h') {
      targetTime = isRealtimeTicking
        ? new Date(nowMs)
        : localDayMinuteToDate(ephemeris.dateStr, day24hMin, location.lon);
    } else if (ephemeris.sunsetOrSunrise) {
      targetTime = new Date(ephemeris.sunsetOrSunrise.getTime() + offsetMin * 60000);
    }
    if (!targetTime) return null;
    const observer = new Astronomy.Observer(
      location.lat,
      location.lon,
      location.elevationMeters ?? 0,
    );
    return computeCelestialGeometry(targetTime, observer, atmosphere);
  }, [
    scrubberMode,
    isRealtimeTicking,
    nowMs,
    ephemeris.dateStr,
    ephemeris.sunsetOrSunrise,
    day24hMin,
    offsetMin,
    location,
    atmosphere,
  ]);

  // Live planet positions at the exact scrubbed / real-time moment so planets move across the 24h sky!
  const livePlanets = useMemo(() => {
    if (!liveGeom) return nearbyPlanets;
    return findNearbyPlanets(liveGeom.time, location, liveGeom.moon, atmosphere);
  }, [liveGeom, location, atmosphere, nearbyPlanets]);

  // Aim camera cleanly toward the live Moon / Sun / fixed observatory azimuth when entering LIVE mode
  useEffect(() => {
    if (!isVisible || !cesiumViewer || cesiumViewer.isDestroyed() || !liveGeom) return;
    if (scrubberMode !== 'day24h' || !isRealtimeTicking) return;

    let aimAz = horizonCenterAzDeg;
    let aimPitch = DEFAULT_HORIZON_PITCH_DEG;
    if (cameraFacingAzDeg !== undefined) {
      aimAz = cameraFacingAzDeg;
      aimPitch = DEFAULT_HORIZON_PITCH_DEG;
    } else if (liveGeom.moon.apparentAltitude > 0.5) {
      aimAz = liveGeom.moon.azimuth;
      aimPitch = clamp(liveGeom.moon.apparentAltitude - 2, DEFAULT_HORIZON_PITCH_DEG, 60);
    } else if (liveGeom.sun.apparentAltitude > 0.5) {
      aimAz = liveGeom.sun.azimuth;
      aimPitch = clamp(liveGeom.sun.apparentAltitude - 2, DEFAULT_HORIZON_PITCH_DEG, 55);
    }
    const groundHeight = Math.max(450, (location.elevationMeters ?? 0) + 400);
    cesiumViewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(location.lon, location.lat, groundHeight),
      orientation: {
        heading: Cesium.Math.toRadians(aimAz),
        pitch: Cesium.Math.toRadians(aimPitch),
        roll: 0,
      },
    });
    setIsPannedAway(false);
    // Run only when transitioning into Live mode or switching station/view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, scrubberMode, isRealtimeTicking, location.lat, location.lon, cameraFacingAzDeg]);

  // Push live scrubbed / real-time moment straight into Cesium so the real 3D Sun tracks live!
  useEffect(() => {
    if (isVisible && liveGeom) {
      onScrubTimeChange(liveGeom.time);
    } else if (!isVisible) {
      onScrubTimeChange(null);
    }
  }, [isVisible, liveGeom, onScrubTimeChange]);

  // Live instant criteria evaluation at the exact scrubbed minute (localized!)
  const instantCriteria = useMemo(
    () => (liveGeom ? evaluateLocalizedInstantCriteria(liveGeom, ephemeris, t) : null),
    [liveGeom, ephemeris, t],
  );

  // Keep latest render parameters in a ref so Cesium's 60fps postRender draws with zero React lag
  const drawStateRef = useRef({
    liveGeom,
    instantCriteria,
    ephemeris,
    nearbyPlanets: livePlanets,
    trajectory: scrubberMode === 'day24h' ? [] : trajectory,
    weather,
    skyCloudField,
    showClouds,
    showGrid,
    showBinoculars,
    showCriteriaHud,
    showMoonLoupe: moonHovered || moonLoupePinned,
    horizonCenterAzDeg,
    t,
    isRtl: dir === 'rtl',
  });
  drawStateRef.current = {
    liveGeom,
    instantCriteria,
    ephemeris,
    nearbyPlanets: livePlanets,
    trajectory: scrubberMode === 'day24h' ? [] : trajectory,
    weather,
    skyCloudField,
    showClouds,
    showGrid,
    showBinoculars,
    showCriteriaHud,
    showMoonLoupe: moonHovered || moonLoupePinned,
    horizonCenterAzDeg,
    t,
    isRtl: dir === 'rtl',
  };

  const renderHudFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const {
      liveGeom: geom,
      instantCriteria: criteriaHud,
      nearbyPlanets: planets,
      trajectory: traj,
      weather: liveWeather,
      skyCloudField: cloudField,
      showClouds: cloudsOn,
      showGrid: gridOn,
      showBinoculars: binoOn,
      showCriteriaHud: criteriaOn,
      showMoonLoupe: loupeVisible,
      horizonCenterAzDeg: centerAz,
      t: dict,
      isRtl,
    } = drawStateRef.current;
    const redLight = false;

    if (!canvas || !geom) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const isCompact = w < 560;
    ctx.clearRect(0, 0, w, h);

    // Use live Cesium camera projection when available (pixel-locked to real 3D horizon & Sun!)
    let project: (azDeg: number, altDeg: number) => { x: number; y: number } | null;
    let pxPerDeg: number;
    let viewAzDeg = centerAz;

    if (cesiumViewer && !cesiumViewer.isDestroyed()) {
      const proj = makeCesiumProjector(cesiumViewer);
      project = proj.project;
      pxPerDeg = proj.pxPerDeg;
      pxPerDegRef.current = pxPerDeg;
      viewAzDeg = ((Cesium.Math.toDegrees(cesiumViewer.camera.heading) % 360) + 360) % 360;
    } else {
      // Fallback 2D projection if WebGL failed
      const fovAzDeg = 60;
      pxPerDeg = w / fovAzDeg;
      pxPerDegRef.current = pxPerDeg;
      const horizonY = h * 0.7;
      ctx.fillStyle = redLight ? '#120303' : '#091426';
      ctx.fillRect(0, 0, w, h);
      project = (azDeg: number, altDeg: number) => {
        let diff = ((azDeg - centerAz + 540) % 360) - 180;
        if (diff < -180) diff += 360;
        return { x: w / 2 + diff * pxPerDeg, y: horizonY - altDeg * pxPerDeg };
      };
    }

    // Use unrefracted Sun/Moon coordinates to match Cesium's exact geometric Sun position (zero jump!)
    const sunPt = project(geom.sun.azimuth, geom.sun.altitude);
    const moonPt = project(geom.moon.azimuth, geom.moon.altitude);

    // 0a. Realistic solar twilight & night darkening of sky dome + terrain + emerging starfield
    drawTwilightAndNightAtmosphere(
      ctx,
      w,
      h,
      project,
      pxPerDeg,
      viewAzDeg,
      geom.sun.azimuth,
      geom.sun.apparentAltitude,
      redLight,
    );

    // 0b. Open-Meteo Multi-Layer Horizon Clouds & Atmospheric Haze (world-locked 360°, clipped above terrain!)
    if (cloudsOn && liveWeather) {
      drawWeatherAtmosphere(
        ctx,
        w,
        h,
        project,
        pxPerDeg,
        viewAzDeg,
        geom.sun.azimuth,
        geom.sun.altitude,
        liveWeather,
        cloudField,
        redLight,
      );
    }

    // 1. Optional 5° Alt-Az coordinate grid projected onto live Cesium 3D sky (full 360° around observer!)
    if (gridOn) {
      ctx.save();
      const azMin = Math.floor((viewAzDeg - 65) / 5) * 5;
      const azMax = Math.ceil((viewAzDeg + 65) / 5) * 5;

      // Altitude curves (0° horizon highlighted + every 5° up to 70°)
      for (let alt = 0; alt <= 70; alt += 5) {
        ctx.beginPath();
        let started = false;
        let labelPt: { x: number; y: number } | null = null;
        for (let az = azMin; az <= azMax; az += 2) {
          const p = project(az, alt);
          if (!p) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
          if (!labelPt && p.x >= 18 && p.x <= 90 && p.y >= 64 && p.y <= h - 90) {
            labelPt = p;
          }
        }
        ctx.strokeStyle =
          alt === 0
            ? redLight
              ? 'rgba(255, 120, 100, 0.55)'
              : 'rgba(242, 183, 73, 0.52)'
            : redLight
              ? 'rgba(255, 110, 90, 0.18)'
              : 'rgba(220, 236, 255, 0.22)';
        ctx.lineWidth = alt === 0 ? 1.25 : 1;
        ctx.stroke();

        if (labelPt && alt > 0) {
          ctx.font = '11px "IBM Plex Mono", monospace';
          ctx.fillStyle = redLight ? 'rgba(255, 160, 145, 0.85)' : 'rgba(232, 242, 255, 0.85)';
          ctx.fillText(`+${alt}°`, 14, labelPt.y - 4);
        }
      }

      // Vertical azimuth meridians (every 5°) + compass ticks along 0° horizon
      ctx.strokeStyle = redLight ? 'rgba(255, 110, 90, 0.16)' : 'rgba(220, 236, 255, 0.18)';
      ctx.lineWidth = 1;
      for (let az = azMin; az <= azMax; az += 5) {
        ctx.beginPath();
        let started = false;
        for (let alt = 0; alt <= 70; alt += 3) {
          const p = project(az, alt);
          if (!p) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();

        const normAz = ((az % 360) + 360) % 360;
        const hp = project(az, 0);
        if (hp && hp.x >= 20 && hp.x <= w - 20 && hp.y >= 40 && hp.y <= h - 90) {
          if (normAz % 10 === 0) {
            ctx.font = '11px "IBM Plex Mono", monospace';
            ctx.fillStyle = redLight ? 'rgba(255, 165, 150, 0.9)' : 'rgba(235, 244, 255, 0.9)';
            ctx.fillText(`${normAz}°`, hp.x - 13, hp.y + 16);
          }
          if (normAz % 45 === 0) {
            ctx.font = '600 12px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
            ctx.fillStyle = redLight ? '#ff9988' : '#f2b749';
            ctx.fillText(localizeCompass(dict, normAz), hp.x - 10, hp.y + 32);
          }
        }
      }
      ctx.restore();
    }

    // 2. Full Moon Trajectory Arc (-20m before sunset to moonset)
    if (traj.length > 1) {
      ctx.save();
      ctx.beginPath();
      let started = false;
      for (const sample of traj) {
        const sp = project(sample.moon.azimuth, sample.moon.altitude);
        if (!sp) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else {
          ctx.lineTo(sp.x, sp.y);
        }
      }
      ctx.strokeStyle = redLight
        ? 'rgba(255, 130, 110, 0.65)'
        : 'rgba(242, 183, 73, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLight ? '#ffb3a6' : '#ffe194';
      for (const sample of traj) {
        const m = sample.offsetFromSunEventMin;
        // Keep arc clean over the full -2h..+2h span: 30m ticks before -30m, 15m ticks near sunset/twilight
        const showTick = m < -30 ? m % 30 === 0 : m % 15 === 0;
        if (!showTick) continue;
        if (sample.moon.altitude < -2.5) continue;
        const sp = project(sample.moon.azimuth, sample.moon.altitude);
        if (!sp) continue;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        const label =
          m === 0
            ? dict.horizon.suMarker
            : m === -120
              ? '-2h'
              : m === -90
                ? '-1h30'
                : m === -60
                  ? '-1h'
                  : `${m > 0 ? '+' : ''}${m}m`;
        ctx.fillText(label, sp.x + 7, sp.y - 4);
      }
      ctx.restore();
    }

    // 3. Nearby bright planets as sky anchors
    for (const planet of planets) {
      if (planet.apparentAltitude < -0.5) continue;
      const pp = project(planet.azimuth, planet.apparentAltitude);
      if (!pp || pp.x < 10 || pp.x > w - 10 || pp.y < 10 || pp.y > h - 80) continue;

      const pSize = clamp(4.2 - planet.magnitude * 0.55, 2.2, 5.5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pSize, 0, Math.PI * 2);
      ctx.fillStyle = redLight ? '#ffb4a6' : '#ffffff';
      ctx.shadowColor = redLight ? '#ff6347' : '#8fc4ff';
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
      ctx.fillStyle = redLight ? '#ffb4a6' : '#eef5ff';
      ctx.fillText(dict.planets[planet.id], pp.x + 9, pp.y + 4);
      ctx.restore();
    }

    // 4. Sun disk (below horizon at exact visual size of Cesium's Sun) & always-visible Sun + altitude label
    if (sunPt) {
      const sunDiskR = Math.max(10, 1.5 * pxPerDeg);
      const sunInBounds =
        sunPt.x >= -sunDiskR && sunPt.x <= w + sunDiskR && sunPt.y >= -sunDiskR && sunPt.y <= h + sunDiskR;
      if (sunInBounds) {
        ctx.save();
        // Smoothly fade in the matching-size solar circle as Cesium's real Sun sets below the horizon
        if (geom.sun.altitude < -0.5) {
          const belowFade = clamp((-0.5 - geom.sun.altitude) / 1.3, 0.15, 1);
          ctx.beginPath();
          ctx.arc(sunPt.x, sunPt.y, sunDiskR, 0, Math.PI * 2);
          ctx.fillStyle = redLight
            ? `rgba(255, 110, 90, ${(0.09 * belowFade).toFixed(3)})`
            : `rgba(255, 214, 130, ${(0.09 * belowFade).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = redLight
            ? `rgba(255, 125, 105, ${(0.82 * belowFade).toFixed(3)})`
            : `rgba(255, 210, 120, ${(0.85 * belowFade).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        const sunAltText = `${dict.horizon.sunLabel} (${geom.sun.apparentAltitude >= 0 ? '+' : ''}${geom.sun.apparentAltitude.toFixed(1)}°)`;
        ctx.font = '600 11.5px ui-monospace, "SF Mono", monospace';
        const sunLabelW = ctx.measureText(sunAltText).width;
        const placeLeft = sunPt.x + sunDiskR + 12 + sunLabelW > w - 14;
        const sunTextX = placeLeft ? sunPt.x - sunDiskR - 10 : sunPt.x + sunDiskR + 10;
        const sunTextY = clamp(sunPt.y + 4, 24, h - 20);
        ctx.textAlign = placeLeft ? 'right' : 'left';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = redLight ? 'rgba(20, 4, 4, 0.82)' : 'rgba(6, 10, 18, 0.78)';
        ctx.strokeText(sunAltText, sunTextX, sunTextY);
        ctx.fillStyle = redLight ? '#ffa899' : '#ffe09c';
        ctx.fillText(sunAltText, sunTextX, sunTextY);
        ctx.restore();
      }
    }

    // 5. 5° Binoculars (10x50) FOV Circle, Crisp Bright-Limb Lunar Crescent & Always-Visible Moon + Altitude Label
    moonHitRef.current =
      moonPt && geom.moon.altitude > -3
        ? { x: moonPt.x, y: moonPt.y, r: Math.max(38, binoOn ? 2.5 * pxPerDeg : 38) }
        : null;

    if (moonPt) {
      const visualMoonR = Math.max(8, 0.34 * pxPerDeg);
      if (binoOn && geom.moon.altitude > -3) {
        const binoRadiusPx = 2.5 * pxPerDeg; // 5° diameter = 2.5° radius
        ctx.save();
        ctx.strokeStyle = redLight
          ? 'rgba(255, 130, 110, 0.72)'
          : 'rgba(242, 183, 73, 0.82)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(moonPt.x, moonPt.y, binoRadiusPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = redLight ? '#ffa899' : '#ffe094';
        ctx.fillText(
          dict.horizon.binocularsLabel,
          moonPt.x + binoRadiusPx + 8,
          moonPt.y - binoRadiusPx + 14,
        );
        ctx.restore();
      }

      if (geom.moon.altitude > -2) {
        drawCrescent(
          ctx,
          moonPt.x,
          moonPt.y,
          visualMoonR,
          geom.illuminationFraction,
          geom.brightLimbAngleRad,
          redLight,
        );
      } else {
        // Subtle dashed ring when Moon is below the horizon
        ctx.save();
        ctx.strokeStyle = redLight ? 'rgba(255, 130, 110, 0.55)' : 'rgba(220, 232, 250, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(moonPt.x, moonPt.y, visualMoonR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Always-visible Moon + altitude label right beside the crescent (avoids +15m trajectory markers on upper-right)
      const moonInViewport =
        moonPt.x >= -24 && moonPt.x <= w + 24 && moonPt.y >= -24 && moonPt.y <= h + 24;
      if (moonInViewport) {
        ctx.save();
        const moonLabelText = `${dict.horizon.moonLabel} (${geom.moon.apparentAltitude >= 0 ? '+' : ''}${geom.moon.apparentAltitude.toFixed(1)}°)`;
        ctx.font = '600 11.5px ui-monospace, "SF Mono", monospace';
        const moonLabelW = ctx.measureText(moonLabelText).width;
        const flipRight = moonPt.x - visualMoonR - 12 - moonLabelW < 12;
        const moonTextX = flipRight ? moonPt.x + visualMoonR + 10 : moonPt.x - visualMoonR - 10;
        const moonTextY = clamp(moonPt.y + 4, 24, h - 20);
        ctx.textAlign = flipRight ? 'left' : 'right';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = redLight ? 'rgba(20, 4, 4, 0.82)' : 'rgba(6, 10, 18, 0.78)';
        ctx.strokeText(moonLabelText, moonTextX, moonTextY);
        ctx.fillStyle = redLight ? '#ffb8ab' : '#f5f5f7';
        ctx.fillText(moonLabelText, moonTextX, moonTextY);
        ctx.restore();
      }

      // 6b. Compact Apple-Glass Live Criteria HUD floating directly above the Moon (only while Moon is in view)
      if (criteriaOn && criteriaHud && moonInViewport) {
        const binoOffset = binoOn ? 2.5 * pxPerDeg + 12 : 24;
        const boxW = isCompact ? Math.min(242, w - 98) : 284;
        const rowH = isCompact ? 16 : 18;
        const headerH = isCompact ? 22 : 24;
        const padX = isCompact ? 10 : 12;
        const padY = isCompact ? 8 : 10;
        const boxH = padY * 2 + headerH + criteriaHud.rows.length * rowH + 4;
        const topSafeY = isCompact ? 68 : 76;
        const leftSafeX = isCompact ? 12 : isRtl ? 148 : 392;
        const rightSafeX = isCompact ? 104 : isRtl ? 392 : 148;
        const bottomSafeY = isCompact ? 156 : 148;

        // Position centered above Moon, clamped safely inside canvas avoiding top HUD & optics loupe
        let boxX = moonPt.x - boxW / 2;
        let boxY = moonPt.y - binoOffset - boxH;
        boxX = clamp(boxX, leftSafeX, Math.max(leftSafeX, w - boxW - rightSafeX));
        boxY = clamp(boxY, topSafeY, Math.max(topSafeY, h - boxH - bottomSafeY));

        ctx.save();

        // Subtle leader line connecting box bottom to Moon / binoculars top
        const anchorY = boxY + boxH;
        const targetY = moonPt.y - (binoOn ? 2.5 * pxPerDeg : 12);
        if (targetY > anchorY + 2 && targetY - anchorY < 160) {
          ctx.strokeStyle = redLight
            ? 'rgba(255, 110, 90, 0.42)'
            : 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(clamp(moonPt.x, boxX + 16, boxX + boxW - 16), anchorY);
          ctx.lineTo(moonPt.x, targetY);
          ctx.stroke();
        }

        // Apple Obsidian Frosted Glass Card
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 14);
        ctx.fillStyle = redLight ? 'rgba(22, 6, 6, 0.86)' : 'rgba(22, 22, 26, 0.78)';
        ctx.fill();
        ctx.strokeStyle = redLight
          ? 'rgba(255, 100, 82, 0.36)'
          : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Live Moon altitude in degrees on right side of header (aligns with tabular scores below)
        const moonAltText = `${dict.horizon.moonLabel} ${geom.moon.apparentAltitude >= 0 ? '+' : ''}${geom.moon.apparentAltitude.toFixed(1)}°`;
        ctx.font = isCompact
          ? '500 10px ui-monospace, "SF Mono", monospace'
          : '500 11px ui-monospace, "SF Mono", monospace';
        const moonAltW = ctx.measureText(moonAltText).width;
        ctx.fillStyle = redLight ? '#ffb3a6' : '#f5c451';
        ctx.textAlign = 'right';
        ctx.fillText(moonAltText, boxX + boxW - padX, boxY + padY + 12);

        // Live sky status / blocker headline on left
        ctx.font = isCompact
          ? '600 10.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif'
          : '600 11.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
        ctx.fillStyle = redLight ? '#ffb3a6' : criteriaHud.headlineColorHex;
        ctx.textAlign = 'left';
        const maxHeadlineW = Math.max(80, boxW - padX * 2 - moonAltW - 10);
        ctx.fillText(criteriaHud.headlineDe, boxX + padX, boxY + padY + 12, maxHeadlineW);

        // Hairline divider
        const divY = boxY + padY + headerH - 2;
        ctx.strokeStyle = redLight
          ? 'rgba(255, 100, 82, 0.2)'
          : 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.moveTo(boxX + padX, divY);
        ctx.lineTo(boxX + boxW - padX, divY);
        ctx.stroke();

        // Compact 4-criteria summary rows
        criteriaHud.rows.forEach((row, idx) => {
          const ry = divY + (isCompact ? 13 : 15) + idx * rowH;

          // Color bar (3x10 px, rounded)
          ctx.fillStyle = redLight ? '#ff7c68' : row.colorHex;
          ctx.beginPath();
          ctx.roundRect(boxX + padX, ry - 8, 3, 10, 1.5);
          ctx.fill();

          // Criterion name
          ctx.font = isCompact
            ? '500 10.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif'
            : '500 11px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
          ctx.fillStyle = redLight ? '#ffb3a6' : '#f5f5f7';
          ctx.textAlign = 'left';
          ctx.fillText(row.name, boxX + padX + 8, ry);

          // Compact status
          ctx.font = isCompact
            ? '400 10px -apple-system, BlinkMacSystemFont, system-ui, sans-serif'
            : '400 10.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
          ctx.fillStyle = redLight ? '#d88578' : 'rgba(235, 235, 245, 0.68)';
          const statusLabel = isCompact
            ? row.statusDe
                .replace('Nur Fernglas/Teleskop', 'Fernglas')
                .replace('Erfüllt (≥8° / ≥5°)', 'Erfüllt')
                .replace('Evtl. bloßes Auge', 'Evtl. Auge')
            : row.statusDe;
          ctx.fillText(statusLabel, boxX + padX + (isCompact ? 48 : 58), ry);

          // Live score / threshold on right in tabular mono
          ctx.font = isCompact
            ? '400 10px ui-monospace, "SF Mono", monospace'
            : '400 10.5px ui-monospace, "SF Mono", monospace';
          ctx.fillStyle = redLight ? '#ffa899' : 'rgba(235, 235, 245, 0.62)';
          ctx.textAlign = 'right';
          ctx.fillText(row.valueText, boxX + boxW - padX, ry);
        });

        ctx.restore();
      }
    }

    // 6c. Off-screen Moon direction cue when user panned away while looking around 360°
    const moonVisibleNow =
      moonPt !== null &&
      moonPt.x >= 8 &&
      moonPt.x <= w - 8 &&
      moonPt.y >= 8 &&
      moonPt.y <= h - 8;
    if (!moonVisibleNow) {
      const dAzToMoon = shortestAngleDeltaDeg(viewAzDeg, geom.moon.azimuth);
      const isRight = dAzToMoon >= 0;
      const cueText = isRight
        ? dict.horizon.offscreenMoonRight(
            localizeCompass(dict, geom.moon.azimuth),
            Math.round(geom.moon.azimuth),
          )
        : dict.horizon.offscreenMoonLeft(
            localizeCompass(dict, geom.moon.azimuth),
            Math.round(geom.moon.azimuth),
          );
      ctx.save();
      ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
      const tw = ctx.measureText(cueText).width;
      const pillW = tw + 22;
      const pillH = 28;
      const pillX = isRight
        ? w - pillW - (isCompact ? 14 : isRtl ? 388 : 16)
        : isCompact
          ? 14
          : isRtl
            ? 16
            : 388;
      const pillY = Math.round(h * 0.44);
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 14);
      ctx.fillStyle = redLight ? 'rgba(22, 6, 6, 0.84)' : 'rgba(22, 22, 26, 0.78)';
      ctx.fill();
      ctx.strokeStyle = redLight ? 'rgba(255, 110, 90, 0.45)' : 'rgba(245, 196, 81, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = redLight ? '#ffb3a6' : '#f5c451';
      ctx.textAlign = 'center';
      ctx.fillText(cueText, pillX + pillW / 2, pillY + 18);
      ctx.restore();
    }

    // 7. Contextual Moon Optics Loupe — appears cleanly beside the Moon ONLY on hover or tap/click!
    if (loupeVisible && moonPt && geom.moon.altitude > -3) {
      const isVerticalRail = w <= 960;
      const loupeR = isCompact ? 38 : 48;
      const gap = (binoOn ? 2.5 * pxPerDeg : 18) + loupeR + 14;
      const leftSafe = isVerticalRail ? loupeR + 14 : isRtl ? loupeR + 24 : 384 + loupeR;
      const rightSafe = w - loupeR - (isVerticalRail ? 62 : isRtl ? 384 : 24);
      const topSafe = 68 + loupeR;
      const bottomSafe = h - (isCompact ? 176 : 168) - loupeR;

      // Prefer right of Moon if room, otherwise flip cleanly to left of Moon
      const preferRight = moonPt.x + gap <= rightSafe;
      const rawX = preferRight ? moonPt.x + gap : moonPt.x - gap;
      const loupeX = clamp(rawX, Math.min(leftSafe, rightSafe), Math.max(leftSafe, rightSafe));
      const loupeY = clamp(moonPt.y, Math.min(topSafe, bottomSafe), Math.max(topSafe, bottomSafe));

      ctx.save();
      // Subtle hairline connector from loupe edge to Moon
      const dxL = moonPt.x - loupeX;
      const dyL = moonPt.y - loupeY;
      const distL = Math.hypot(dxL, dyL);
      if (distL > loupeR + 12) {
        const ux = dxL / distL;
        const uy = dyL / distL;
        ctx.strokeStyle = redLight
          ? 'rgba(255, 110, 90, 0.4)'
          : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(loupeX + ux * loupeR, loupeY + uy * loupeR);
        ctx.lineTo(moonPt.x - ux * 12, moonPt.y - uy * 12);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
      ctx.fillStyle = redLight ? 'rgba(22, 6, 6, 0.88)' : 'rgba(22, 22, 26, 0.82)';
      ctx.fill();
      ctx.strokeStyle = redLight ? 'rgba(255, 110, 90, 0.45)' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      drawCrescent(
        ctx,
        loupeX,
        loupeY,
        isCompact ? 22 : 28,
        geom.illuminationFraction,
        geom.brightLimbAngleRad,
        redLight,
      );

      // Compact glass pill below loupe for crisp contrast on bright sky
      const statsText = `${(geom.illuminationFraction * 100).toFixed(2)} % · W' ${geom.crescentWidthArcmin.toFixed(2)}'`;
      ctx.font = isCompact
        ? '500 10px ui-monospace, "SF Mono", monospace'
        : '500 11px ui-monospace, "SF Mono", monospace';
      const sw = ctx.measureText(statsText).width + 14;
      const sh = 20;
      const sx = clamp(loupeX - sw / 2, 10, w - sw - 10);
      const sy = loupeY + loupeR + 6;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 10);
      ctx.fillStyle = redLight ? 'rgba(22, 6, 6, 0.86)' : 'rgba(22, 22, 26, 0.78)';
      ctx.fill();
      ctx.fillStyle = redLight ? '#ffb4a6' : '#f5f5f7';
      ctx.textAlign = 'center';
      ctx.fillText(statsText, sx + sw / 2, sy + 13.5);
      ctx.restore();
    }
  }, [cesiumViewer]);

  // Bind directly to Cesium's postRender event so the HUD stays 100% pixel-locked at 60fps
  useEffect(() => {
    if (!isVisible) return;
    renderHudFrame();

    if (cesiumViewer && !cesiumViewer.isDestroyed()) {
      const removeListener = cesiumViewer.scene.postRender.addEventListener(renderHudFrame);
      return () => {
        removeListener();
      };
    }

    const onResize = () => renderHudFrame();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [
    isVisible,
    cesiumViewer,
    renderHudFrame,
    liveGeom,
    instantCriteria,
    weather,
    showClouds,
    showGrid,
    showBinoculars,
    showCriteriaHud,
    moonHovered,
    moonLoupePinned,
    t,
    dir,
  ]);

  if (!liveGeom) {
    return (
      <div className="sky-empty">
        <h3>{t.horizon.noSunsetTitle}</h3>
        <p>{t.horizon.noSunsetBody}</p>
        <button type="button" className="btn-secondary" onClick={onBackToGlobe}>
          {t.horizon.backToGlobe}
        </button>
      </div>
    );
  }

  const formattedDate = formatFullDate(ephemeris.dateStr, locale);
  const isEvening = ephemeris.crescentType === 'evening';
  const isLiveNowActive = scrubberMode === 'day24h' && isRealtimeTicking;
  const isTwilightMode = scrubberMode === 'twilight';

  const currentLocalHhMm = formatLocalTime(liveGeom.time, location.lon).slice(0, 5);
  const statusLabel = isLiveNowActive
    ? liveT.liveRealtimeLabel
    : scrubberMode === 'day24h'
      ? liveT.day24hLabel
      : offsetMin === 0
        ? isEvening
          ? t.horizon.sunsetLabel
          : t.horizon.sunriseLabel
        : offsetMin < 0
          ? t.horizon.minBeforeEvent(Math.abs(offsetMin), isEvening)
          : t.horizon.minAfterEvent(offsetMin, isEvening);

  const activateNowToolbar = () => {
    setIsPlaying(false);
    setDatePopoverOpen(false);
    const now = Date.now();
    setNowMs(now);
    setScrubberMode('day24h');
    setDay24hMin(getLocalDayMinute(new Date(now), location.lon));
    setIsRealtimeTicking(true);
    onEnableLiveNow();
  };

  const activateSightingMode = (targetOffset?: number) => {
    setIsPlaying(false);
    setIsRealtimeTicking(false);
    setScrubberMode('twilight');
    if (targetOffset !== undefined) {
      setOffsetMin(targetOffset);
    }
    onExitLiveClock();
  };

  return (
    <div className="sky-stage">
      <canvas
        ref={canvasRef}
        className={`sky-canvas ${isDraggingLook ? 'is-dragging' : ''} ${moonHovered && !isDraggingLook ? 'is-moon-hover' : ''}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerLeave}
        onDoubleClick={recenterLook}
        aria-label={t.horizon.canvasAria}
      />

      {/* Top-Right (or Top-Left in RTL) Pure Icon-Only Overlay Pill */}
      <div className="sky-icon-pill glass-panel" data-tour="horizon-filters" role="group" aria-label={t.nav.horizon}>
        {isPannedAway && (
          <button
            type="button"
            className="icon-circle-btn is-accent"
            onClick={recenterLook}
            title={t.horizon.recenterTitle}
            aria-label={t.horizon.recenterTitle}
          >
            <TargetIcon size={16} />
          </button>
        )}
        {nearbyFeedCount > 0 && (
          <button
            type="button"
            className={`icon-circle-btn ${livePipOpen ? 'is-live-active' : ''}`}
            onClick={onToggleLivePip}
            title={`${livePipOpen ? liveT.hideLive : liveT.watchLive} (${nearbyFeedCount})`}
            aria-label={`${filterT.tabNearby} (${nearbyFeedCount})`}
            aria-pressed={livePipOpen}
          >
            <VideoIcon size={16} />
          </button>
        )}
        <button
          type="button"
          className={`icon-circle-btn ${showClouds ? 'is-active' : ''}`}
          onClick={() => setShowClouds((v) => !v)}
          title={cloudT.horizonCloudsTitle}
          aria-label={cloudT.horizonCloudsTitle}
          aria-pressed={showClouds}
        >
          <CloudIcon size={16} />
        </button>
        <button
          type="button"
          className={`icon-circle-btn ${showGrid ? 'is-active' : ''}`}
          onClick={() => setShowGrid((v) => !v)}
          title={t.horizon.gridTitle}
          aria-label={t.horizon.gridTitle}
        >
          <GridIcon size={16} />
        </button>
        <button
          type="button"
          className={`icon-circle-btn ${showBinoculars ? 'is-active' : ''}`}
          onClick={() => setShowBinoculars((v) => !v)}
          title={t.horizon.binocularsTitle}
          aria-label={t.horizon.binocularsTitle}
        >
          <BinocularsIcon size={16} />
        </button>
        <button
          type="button"
          data-tour="horizon-criteria-btn"
          className={`icon-circle-btn ${showCriteriaHud ? 'is-active' : ''}`}
          onClick={() => setShowCriteriaHud((v) => !v)}
          title={t.horizon.criteriaTitle}
          aria-label={t.horizon.criteriaTitle}
        >
          <ChecklistIcon size={16} />
        </button>
      </div>

      {/* Floating Frosted Glass Unified Date + Context Time Dock */}
      <div className="sky-scrubber-dock glass-panel" data-tour="time-dock">
        {/* Floating Date & Hijri Picker Popover right above the dock (works on Desktop & iPhone!) */}
        {datePopoverOpen && (
          <div className="dock-date-popover glass-panel" role="dialog" aria-label={liveT.pickDateTitle}>
            <div className="dock-popover-head">
              <span>{liveT.pickDateTitle}</span>
              <button
                type="button"
                className="icon-mini-btn"
                onClick={() => setDatePopoverOpen(false)}
                aria-label={liveT.closeTitle}
              >
                <CloseIcon size={13} />
              </button>
            </div>
            <div className="date-top-row">
              <select
                aria-label={t.date.hijriMonthLabel}
                className="soft-field soft-field-grow"
                value={hijriMonth}
                onChange={(e) => onHijriChange(hijriYear, Number(e.target.value))}
              >
                {t.hijriMonths.map((name, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <input
                aria-label={t.date.hijriYearLabel}
                type="number"
                className="soft-field soft-year mono-num"
                min={1360}
                max={1500}
                value={hijriYear}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val >= 1360 && val <= 1500) {
                    onHijriChange(val, hijriMonth);
                  }
                }}
              />
              <input
                aria-label={t.date.gregorianDateLabel}
                type="date"
                className="soft-field soft-date-input mono-num"
                value={dateStr}
                min="1940-01-01"
                max="2099-12-31"
                onChange={(e) => {
                  if (e.target.value) {
                    setIsRealtimeTicking(false);
                    onDateChange(e.target.value, scrubberMode === 'day24h');
                  }
                }}
              />
            </div>
            <div className="evening-well" role="group" aria-label={t.date.eveningsGroupLabel}>
              {hijriInfo.candidateDates.map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  className={`evening-seg-btn mono-num ${dateStr === d && isTwilightMode ? 'is-active' : ''}`}
                  onClick={() => {
                    activateSightingMode(0);
                    onDateChange(d, false);
                    setDatePopoverOpen(false);
                  }}
                  title={`${t.date.eveningLabel(idx)}: ${d}`}
                >
                  {formatShortDayMonth(d, locale)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Top Row: Place + Interactive Date Stepper/Picker on left | Sighting ↔ ● Now Mode Switch on right */}
        <div className="sky-scrubber-meta">
          <div className="dock-place-date">
            <span className="sky-scrubber-place">
              {location.name ?? t.search.defaultLocation}
            </span>
            <div className="dock-date-chip" role="group" aria-label={liveT.pickDateTitle}>
              <button
                type="button"
                className="dock-date-step"
                onClick={() => {
                  setIsPlaying(false);
                  setIsRealtimeTicking(false);
                  onDateChange(addUtcDays(dateStr, -1), scrubberMode === 'day24h');
                }}
                title={liveT.prevDayTitle}
                aria-label={liveT.prevDayTitle}
              >
                <ChevronLeftIcon size={13} />
              </button>
              <button
                type="button"
                className={`dock-date-trigger mono-num ${datePopoverOpen ? 'is-active' : ''}`}
                onClick={() => setDatePopoverOpen((v) => !v)}
                title={liveT.pickDateTitle}
                aria-expanded={datePopoverOpen}
              >
                {formattedDate}
              </button>
              <button
                type="button"
                className="dock-date-step"
                onClick={() => {
                  setIsPlaying(false);
                  setIsRealtimeTicking(false);
                  onDateChange(addUtcDays(dateStr, 1), scrubberMode === 'day24h');
                }}
                title={liveT.nextDayTitle}
                aria-label={liveT.nextDayTitle}
              >
                <ChevronRightIcon size={13} />
              </button>
            </div>
          </div>

          <div className="dock-mode-switch" role="tablist" aria-label={t.horizon.scrubberAria}>
            <button
              type="button"
              role="tab"
              aria-selected={isTwilightMode}
              className={`dock-mode-btn ${isTwilightMode ? 'is-active' : ''}`}
              onClick={() => activateSightingMode()}
              title={liveT.sightingModeTitle}
            >
              {liveT.sightingMode}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isTwilightMode}
              className={`dock-mode-btn dock-mode-now ${!isTwilightMode ? 'is-active' : ''}`}
              onClick={activateNowToolbar}
              title={liveT.nowTitle}
            >
              <span className="live-dot" aria-hidden="true" />
              <span>{liveT.nowButton}</span>
            </button>
          </div>
        </div>

        {/* Context-Aware Time Toolbar: Sighting Twilight Controls OR Free 24h Live Time Picker */}
        <div className="sky-scrubber-controls">
          <button
            type="button"
            className="play-circle-btn"
            onClick={() => {
              setIsRealtimeTicking(false);
              setIsPlaying((p) => !p);
            }}
            title={isPlaying ? t.horizon.pauseTitle : t.horizon.playTitle}
            aria-label={isPlaying ? t.horizon.pauseTitle : t.horizon.playTitle}
          >
            {isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
          </button>

          {isTwilightMode ? (
            <div className="jump-pill-group" role="group" aria-label={t.horizon.scrubberAria}>
              <button
                type="button"
                className={`jump-pill-btn mono-num ${offsetMin === -120 ? 'is-active' : ''}`}
                onClick={() => activateSightingMode(clamp(-120, minOffset, maxOffset))}
                title={t.horizon.minBeforeEvent(120, isEvening)}
              >
                -2h
              </button>
              <button
                type="button"
                className={`jump-pill-btn mono-num ${offsetMin === -60 ? 'is-active' : ''}`}
                onClick={() => activateSightingMode(clamp(-60, minOffset, maxOffset))}
                title={t.horizon.minBeforeEvent(60, isEvening)}
              >
                -1h
              </button>
              <button
                type="button"
                className={`jump-pill-btn mono-num desktop-only ${offsetMin === -15 ? 'is-active' : ''}`}
                onClick={() => activateSightingMode(clamp(-15, minOffset, maxOffset))}
                title={t.horizon.minus15Title}
              >
                -15m
              </button>
              <button
                type="button"
                className={`jump-pill-btn ${offsetMin === 0 ? 'is-active' : ''}`}
                onClick={() => activateSightingMode(0)}
                title={t.horizon.sunsetTitle}
                aria-label={t.horizon.sunsetTitle}
              >
                <HorizonIcon size={13} />
              </button>
              <button
                type="button"
                className={`jump-pill-btn ${offsetMin === clamp(bestOffsetMin, minOffset, maxOffset) ? 'is-active' : ''}`}
                onClick={() => activateSightingMode(clamp(bestOffsetMin, minOffset, maxOffset))}
                title={t.horizon.bestTimeTitle}
                aria-label={t.horizon.bestTimeTitle}
              >
                <StarIcon size={12} />
              </button>
            </div>
          ) : (
            <div className="jump-pill-group dock-time-toolbar" role="group" aria-label={liveT.pickTimeTitle}>
              <button
                type="button"
                className="jump-pill-btn mono-num"
                onClick={() => {
                  setIsPlaying(false);
                  setIsRealtimeTicking(false);
                  setDay24hMin((m) => (m - 60 + 1440) % 1440);
                }}
                title={liveT.minusHourTitle}
              >
                -1h
              </button>
              <input
                type="time"
                aria-label={liveT.pickTimeTitle}
                className="dock-time-input mono-num"
                value={currentLocalHhMm}
                onChange={(e) => {
                  const [hh, mm] = e.target.value.split(':').map(Number);
                  if (Number.isFinite(hh) && Number.isFinite(mm)) {
                    setIsPlaying(false);
                    setIsRealtimeTicking(false);
                    setDay24hMin(hh * 60 + mm);
                  }
                }}
              />
              <button
                type="button"
                className="jump-pill-btn mono-num"
                onClick={() => {
                  setIsPlaying(false);
                  setIsRealtimeTicking(false);
                  setDay24hMin((m) => (m + 60) % 1440);
                }}
                title={liveT.plusHourTitle}
              >
                +1h
              </button>
              {!isRealtimeTicking && (
                <button
                  type="button"
                  className="jump-pill-btn dock-now-reset"
                  onClick={activateNowToolbar}
                  title={liveT.syncNowShort}
                  aria-label={liveT.syncNowShort}
                >
                  <RefreshIcon size={12} />
                </button>
              )}
            </div>
          )}

          <input
            type="range"
            className="sky-range"
            min={isTwilightMode ? minOffset : 0}
            max={isTwilightMode ? maxOffset : 1439}
            step={1}
            value={isTwilightMode ? offsetMin : day24hMin}
            aria-label={t.horizon.scrubberAria}
            onChange={(e) => {
              setIsPlaying(false);
              const val = Number(e.target.value);
              if (isTwilightMode) {
                setOffsetMin(val);
              } else {
                setIsRealtimeTicking(false);
                setDay24hMin(val);
              }
            }}
          />
        </div>

        <div className="sky-scrubber-foot mono-num">
          <span className="dock-foot-time">
            <span>{formatLocalTime(liveGeom.time, location.lon)}</span>
            <span className={`sky-scrubber-offset ${isLiveNowActive ? 'is-live-now' : ''}`}>
              · {statusLabel}
            </span>
          </span>
          <span>
            {t.horizon.moonLabel}: {localizeCompass(t, liveGeom.moon.azimuth)}{' '}
            {liveGeom.moon.azimuth.toFixed(1)}° · {t.horizon.heightShort}{' '}
            {liveGeom.moon.apparentAltitude.toFixed(1)}°
          </span>
        </div>
      </div>
    </div>
  );
}
