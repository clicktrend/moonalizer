import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtmosphericConditions,
  ObserverLocation,
  SightingAnalysis,
} from '../core/types';
import { computeCelestialGeometry } from '../core/ephemeris';
import { azimuthToCompassDe, formatLocalTime } from '../core/guide';
import * as Astronomy from 'astronomy-engine';

interface HorizonSkyViewProps {
  analysis: SightingAnalysis;
  location: ObserverLocation;
  atmosphere?: AtmosphericConditions;
  redLightMode: boolean;
  isVisible: boolean;
  onBackToGlobe: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Computes realistic twilight sky colors driven by solar altitude.
 */
function twilightSkyColors(sunAltDeg: number, redLight: boolean): {
  zenith: string;
  mid: string;
  horizon: string;
  glowAlpha: number;
} {
  if (redLight) {
    const t = clamp((sunAltDeg + 12) / 16, 0, 1);
    return {
      zenith: lerpRgb([10, 2, 2], [32, 6, 6], t),
      mid: lerpRgb([18, 4, 4], [58, 12, 10], t),
      horizon: lerpRgb([30, 7, 7], [96, 22, 16], t),
      glowAlpha: 0.35 * t,
    };
  }

  // sunAltDeg: +4 (bright pre-sunset) -> 0 (sunset) -> -6 (civil twilight) -> -12 (nautical twilight)
  if (sunAltDeg >= 0) {
    const t = clamp(sunAltDeg / 5, 0, 1);
    return {
      zenith: lerpRgb([22, 52, 102], [44, 102, 168], t),
      mid: lerpRgb([88, 118, 152], [116, 166, 208], t),
      horizon: lerpRgb([238, 158, 92], [234, 212, 178], t),
      glowAlpha: 0.85,
    };
  }
  if (sunAltDeg >= -6) {
    const t = clamp((sunAltDeg + 6) / 6, 0, 1);
    return {
      zenith: lerpRgb([8, 16, 36], [22, 52, 102], t),
      mid: lerpRgb([24, 42, 76], [88, 118, 152], t),
      horizon: lerpRgb([138, 72, 48], [238, 158, 92], t),
      glowAlpha: lerp(0.32, 0.82, t),
    };
  }
  const t = clamp((sunAltDeg + 14) / 8, 0, 1);
  return {
    zenith: lerpRgb([4, 7, 16], [8, 16, 36], t),
    mid: lerpRgb([9, 15, 30], [24, 42, 76], t),
    horizon: lerpRgb([24, 32, 52], [138, 72, 48], t),
    glowAlpha: lerp(0.04, 0.32, t),
  };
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
  // Rotate so +X points toward the Sun (bright limb direction)
  // Canvas angle: 0 = right (+X), -PI/2 = up (-Y).
  // Our brightLimbAngleRad: 0 = up, +PI/2 = right, PI = down.
  const canvasSunAngle = brightLimbAngleRad - Math.PI / 2;
  ctx.rotate(canvasSunAngle);

  // Subtle earthshine disk
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = redLight ? 'rgba(255, 110, 90, 0.10)' : 'rgba(200, 215, 240, 0.11)';
  ctx.fill();

  // Illuminated limb on the +X side (facing Sun)
  const k = clamp(illuminationFraction, 0.002, 0.998);
  // Terminator ellipse x-radius: cos(phaseAngle) = 2*k - 1
  const termRx = Math.abs(2 * k - 1) * radius;

  ctx.beginPath();
  // Outer sunlit semicircle on +X side: from -PI/2 to +PI/2 clockwise
  ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  // Inner terminator returning from +PI/2 to -PI/2
  if (k < 0.5) {
    // Crescent: terminator curves into +X side
    ctx.ellipse(0, 0, termRx, radius, 0, Math.PI / 2, -Math.PI / 2, true);
  } else {
    // Gibbous: terminator curves into -X side
    ctx.ellipse(0, 0, termRx, radius, 0, Math.PI / 2, -Math.PI / 2, false);
  }
  ctx.closePath();

  const moonColor = redLight ? '#ff9d8f' : '#fff8e3';
  ctx.shadowColor = redLight ? 'rgba(255, 80, 60, 0.7)' : 'rgba(255, 244, 210, 0.85)';
  ctx.shadowBlur = Math.max(4, radius * 0.45);
  ctx.fillStyle = moonColor;
  ctx.fill();

  ctx.restore();
}

export function HorizonSkyView({
  analysis,
  location,
  atmosphere,
  redLightMode,
  isVisible,
  onBackToGlobe,
}: HorizonSkyViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasTick, setCanvasTick] = useState(0);
  const { ephemeris, nearbyPlanets, trajectory } = analysis;

  // Redraw crisply on viewport resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setCanvasTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Determine scrubber range (minutes offset from sunset/sunrise)
  const minOffset = trajectory.length ? trajectory[0].offsetFromSunEventMin : -20;
  const maxOffset = trajectory.length
    ? trajectory[trajectory.length - 1].offsetFromSunEventMin
    : 75;

  const bestOffsetMin = useMemo(() => {
    if (!ephemeris.sunsetOrSunrise || !ephemeris.bestTime) return 15;
    return Math.round(
      (ephemeris.bestTime.getTime() - ephemeris.sunsetOrSunrise.getTime()) / 60000,
    );
  }, [ephemeris.sunsetOrSunrise, ephemeris.bestTime]);

  // Default to exact sunset/sunrise (0 min) so the Horizon View opens right at the solar horizon
  const [offsetMin, setOffsetMin] = useState<number>(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showBinoculars, setShowBinoculars] = useState(true);
  const [showCalibration, setShowCalibration] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  // Reset scrubber to exact sunset/sunrise (0 min) when location, date, or view opens
  useEffect(() => {
    setOffsetMin(clamp(0, minOffset, maxOffset));
    setIsPlaying(false);
  }, [minOffset, maxOffset, ephemeris.dateStr, location.lat, location.lon, isVisible]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setOffsetMin((prev) => {
        if (prev >= maxOffset) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [isPlaying, maxOffset]);

  // Compute exact live sky geometry at the scrubbed minute
  const liveGeom = useMemo(() => {
    if (!ephemeris.sunsetOrSunrise) return null;
    const t = new Date(ephemeris.sunsetOrSunrise.getTime() + offsetMin * 60000);
    const observer = new Astronomy.Observer(
      location.lat,
      location.lon,
      location.elevationMeters ?? 0,
    );
    return computeCelestialGeometry(t, observer, atmosphere);
  }, [ephemeris.sunsetOrSunrise, offsetMin, location, atmosphere]);

  // Draw the interactive sky dome canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !liveGeom || !ephemeris.sunsetOrSunrise) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Field of view: centered horizontally between Sun & Moon at Best Time
    const centerAz = ephemeris.atSunEvent
      ? ephemeris.atSunEvent.sun.azimuth + (ephemeris.atSunEvent.dazSigned || 0) * 0.45
      : liveGeom.sun.azimuth;

    const fovAzDeg = 52;
    const fovAltDeg = (fovAzDeg * h) / w;
    const horizonY = h * 0.78;
    const pxPerDeg = w / fovAzDeg;

    const azToX = (az: number) => {
      let diff = ((az - centerAz + 540) % 360) - 180;
      if (diff < -180) diff += 360;
      return w / 2 + diff * pxPerDeg;
    };
    const altToY = (alt: number) => horizonY - alt * pxPerDeg;

    // 1. Twilight sky background
    const sky = twilightSkyColors(liveGeom.sun.apparentAltitude, redLightMode);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, sky.zenith);
    skyGrad.addColorStop(0.55, sky.mid);
    skyGrad.addColorStop(1, sky.horizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Solar glow on the horizon
    const sunX = azToX(liveGeom.sun.azimuth);
    const sunY = altToY(liveGeom.sun.apparentAltitude);
    const glowR = Math.max(w * 0.28, 160);
    const sunGlow = ctx.createRadialGradient(sunX, Math.min(sunY, horizonY + 12), 4, sunX, horizonY, glowR);
    if (redLightMode) {
      sunGlow.addColorStop(0, `rgba(255, 85, 65, ${sky.glowAlpha})`);
      sunGlow.addColorStop(1, 'rgba(255, 85, 65, 0)');
    } else {
      sunGlow.addColorStop(0, `rgba(255, 200, 120, ${sky.glowAlpha})`);
      sunGlow.addColorStop(0.45, `rgba(235, 130, 68, ${sky.glowAlpha * 0.42})`);
      sunGlow.addColorStop(1, 'rgba(235, 130, 68, 0)');
    }
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, horizonY + 10);

    // 2. Ground silhouette below horizon
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, redLightMode ? '#140505' : '#090e18');
    groundGrad.addColorStop(1, redLightMode ? '#090202' : '#04070d');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle distant horizon ridge silhouette
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= w; x += 24) {
      const ridge =
        Math.sin(x * 0.012 + location.lon) * 3.5 +
        Math.sin(x * 0.031 + location.lat) * 1.8;
      ctx.lineTo(x, horizonY - Math.max(0, ridge));
    }
    ctx.lineTo(w, horizonY + 4);
    ctx.lineTo(0, horizonY + 4);
    ctx.closePath();
    ctx.fillStyle = redLightMode ? '#1a0606' : '#0b1220';
    ctx.fill();

    // Horizon line
    ctx.strokeStyle = redLightMode ? 'rgba(255, 110, 90, 0.45)' : 'rgba(220, 232, 248, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();

    // 3. Optional 5° Alt-Az coordinate grid
    if (showGrid) {
      ctx.save();
      ctx.strokeStyle = redLightMode
        ? 'rgba(255, 110, 90, 0.14)'
        : 'rgba(205, 224, 248, 0.14)';
      ctx.fillStyle = redLightMode
        ? 'rgba(255, 145, 130, 0.7)'
        : 'rgba(210, 226, 246, 0.65)';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.lineWidth = 1;

      const maxAltGrid = Math.ceil(fovAltDeg);
      for (let alt = 5; alt <= maxAltGrid; alt += 5) {
        const y = altToY(alt);
        if (y < 14) break;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.fillText(`+${alt}°`, 12, y - 4);
      }

      const startAz = Math.floor((centerAz - fovAzDeg / 2) / 5) * 5;
      const endAz = Math.ceil((centerAz + fovAzDeg / 2) / 5) * 5;
      for (let az = startAz; az <= endAz; az += 5) {
        const normAz = ((az % 360) + 360) % 360;
        const x = azToX(az);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, horizonY);
        ctx.stroke();

        if (normAz % 10 === 0) {
          ctx.fillText(`${normAz}°`, x - 12, horizonY + 18);
        }
        if (normAz % 45 === 0) {
          ctx.save();
          ctx.font = '600 12px "Space Grotesk", sans-serif';
          ctx.fillStyle = redLightMode ? '#ff8b7d' : '#f4f6fa';
          ctx.fillText(azimuthToCompassDe(normAz), x - 8, horizonY + 34);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 4. Moon Trajectory Arc (pre-sunset to moonset!)
    if (trajectory.length > 1) {
      ctx.save();
      ctx.beginPath();
      let started = false;
      for (const sample of trajectory) {
        const sx = azToX(sample.moon.azimuth);
        const sy = altToY(sample.moon.apparentAltitude);
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = redLightMode
        ? 'rgba(255, 130, 110, 0.45)'
        : 'rgba(245, 185, 66, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw key time ticks along the lunar path
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLightMode ? 'rgba(255, 165, 150, 0.85)' : 'rgba(245, 210, 128, 0.85)';
      for (const sample of trajectory) {
        if (sample.offsetFromSunEventMin % 15 !== 0) continue;
        if (sample.moon.apparentAltitude < -1) continue;
        const sx = azToX(sample.moon.azimuth);
        const sy = altToY(sample.moon.apparentAltitude);
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        const label =
          sample.offsetFromSunEventMin === 0
            ? 'SU'
            : `${sample.offsetFromSunEventMin > 0 ? '+' : ''}${sample.offsetFromSunEventMin}m`;
        ctx.fillText(label, sx + 6, sy - 4);
      }
      ctx.restore();
    }

    // 5. Nearby bright planets as sky anchors
    for (const planet of nearbyPlanets) {
      if (planet.apparentAltitude < 0.2) continue;
      const px = azToX(planet.azimuth);
      const py = altToY(planet.apparentAltitude);
      if (px < 10 || px > w - 10 || py < 10 || py > horizonY) continue;

      const pSize = clamp(4.2 - planet.magnitude * 0.55, 2, 5.5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, pSize, 0, Math.PI * 2);
      ctx.fillStyle = redLightMode ? '#ffb4a6' : '#e8f1ff';
      ctx.shadowColor = redLightMode ? '#ff6347' : '#9ec5ff';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = '500 12px "Space Grotesk", sans-serif';
      ctx.fillStyle = redLightMode ? '#ffb4a6' : '#dce8fb';
      ctx.fillText(planet.nameDe, px + 8, py + 4);
      ctx.restore();
    }

    // 6. Sun (above or below horizon marker)
    ctx.save();
    if (liveGeom.sun.apparentAltitude > -0.6) {
      ctx.beginPath();
      ctx.arc(sunX, sunY, Math.max(7, 0.27 * pxPerDeg), 0, Math.PI * 2);
      ctx.fillStyle = redLightMode ? '#ff7c68' : '#fff0b3';
      ctx.shadowColor = redLightMode ? '#ff4433' : '#ffaa33';
      ctx.shadowBlur = 18;
      ctx.fill();
    } else {
      // Sub-horizon reference crosshair
      ctx.strokeStyle = redLightMode ? 'rgba(255, 110, 90, 0.55)' : 'rgba(255, 195, 100, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLightMode ? '#ff9988' : '#ffd285';
      ctx.fillText(`Sonne (${liveGeom.sun.apparentAltitude.toFixed(1)}°)`, sunX + 10, sunY + 3);
    }
    ctx.restore();

    // 7. Moon & Calibration / Binoculars Reticle
    const moonX = azToX(liveGeom.moon.azimuth);
    const moonY = altToY(liveGeom.moon.apparentAltitude);

    // Pre-sunset / solar calibration vector line from Sun -> Moon
    if (showCalibration) {
      ctx.save();
      ctx.strokeStyle = redLightMode
        ? 'rgba(255, 150, 130, 0.5)'
        : 'rgba(126, 211, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(moonX, moonY);
      ctx.stroke();
      ctx.setLineDash([]);

      const midX = (sunX + moonX) / 2;
      const midY = Math.min((sunY + moonY) / 2 - 6, horizonY - 16);
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLightMode ? '#ffa899' : '#9ad8ff';
      ctx.fillText(
        `ΔAz ${liveGeom.dazSigned >= 0 ? '+' : ''}${liveGeom.dazSigned.toFixed(1)}° · ΔH +${liveGeom.arcv.toFixed(1)}°`,
        midX + 12,
        midY,
      );
      ctx.restore();
    }

    // 5° Binoculars (10x50) FOV circle around Moon
    if (showBinoculars && liveGeom.moon.apparentAltitude > -2) {
      const binoRadiusPx = 2.5 * pxPerDeg; // 5° diameter = 2.5° radius
      ctx.save();
      ctx.strokeStyle = redLightMode
        ? 'rgba(255, 130, 110, 0.55)'
        : 'rgba(245, 185, 66, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(moonX, moonY, binoRadiusPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLightMode ? '#ff9988' : '#f5cf78';
      ctx.fillText('10×50 Fernglas (5°)', moonX + binoRadiusPx + 8, moonY - binoRadiusPx + 12);
      ctx.restore();
    }

    // Draw the lunar crescent in the sky (slightly boosted radius so it remains readable at 1x)
    const visualMoonR = Math.max(8, 0.35 * pxPerDeg);
    if (liveGeom.moon.apparentAltitude > -1) {
      drawCrescent(
        ctx,
        moonX,
        moonY,
        visualMoonR,
        liveGeom.illuminationFraction,
        liveGeom.brightLimbAngleRad,
        redLightMode,
      );
    }

    // 8. Optics Loupe (top-right magnified crescent inset showing true horn tilt!)
    const loupeR = 54;
    const loupeX = w - loupeR - 22;
    const loupeY = loupeR + 22;
    ctx.save();
    ctx.beginPath();
    ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    ctx.fillStyle = redLightMode ? 'rgba(18, 4, 4, 0.88)' : 'rgba(8, 14, 26, 0.84)';
    ctx.fill();
    ctx.strokeStyle = redLightMode
      ? 'rgba(255, 110, 90, 0.45)'
      : 'rgba(190, 212, 240, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawCrescent(
      ctx,
      loupeX,
      loupeY,
      30,
      liveGeom.illuminationFraction,
      liveGeom.brightLimbAngleRad,
      redLightMode,
    );

    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillStyle = redLightMode ? '#ffb4a6' : '#d2dff2';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Sichel ${(liveGeom.illuminationFraction * 100).toFixed(2)} %`,
      loupeX,
      loupeY + loupeR + 16,
    );
    ctx.fillText(
      `Breite W' ${liveGeom.crescentWidthArcmin.toFixed(2)}'`,
      loupeX,
      loupeY + loupeR + 30,
    );
    ctx.restore();
  }, [
    liveGeom,
    ephemeris,
    nearbyPlanets,
    trajectory,
    showGrid,
    showBinoculars,
    showCalibration,
    location.lat,
    location.lon,
    redLightMode,
    isVisible,
    canvasTick,
  ]);

  if (!ephemeris.sunsetOrSunrise || !liveGeom) {
    return (
      <div className="sky-empty">
        <h3>Kein Sonnenuntergang für dieses Datum und diesen Breitengrad</h3>
        <p>Wähle eine gemäßigte Breite (zwischen 60° S und 60° N), um die Horizont-Ansicht zu nutzen.</p>
        <button type="button" className="btn-secondary" onClick={onBackToGlobe}>
          Zurück zum 3D-Globus
        </button>
      </div>
    );
  }

  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${location.lat.toFixed(5)},${location.lon.toFixed(5)}&heading=${liveGeom.moon.azimuth.toFixed(1)}&pitch=${Math.max(0, liveGeom.moon.apparentAltitude).toFixed(1)}`;

  return (
    <div className="sky-stage">
      <canvas
        ref={canvasRef}
        className="sky-canvas"
        aria-label="Interaktive Horizont-Ansicht mit Sonne, Mondsichel, Bahnkurve und Planeten"
      />

      <div className="sky-hud-top">
        <button type="button" className="btn-secondary" onClick={onBackToGlobe}>
          Zurück zum Globus
        </button>

        <div className="sky-toggles">
          <button
            type="button"
            className={`chip-toggle ${showGrid ? 'is-active' : ''}`}
            onClick={() => setShowGrid((v) => !v)}
          >
            5°-Gitter
          </button>
          <button
            type="button"
            className={`chip-toggle ${showBinoculars ? 'is-active' : ''}`}
            onClick={() => setShowBinoculars((v) => !v)}
          >
            Fernglas-Kreis
          </button>
          <button
            type="button"
            className={`chip-toggle ${showCalibration ? 'is-active' : ''}`}
            onClick={() => setShowCalibration((v) => !v)}
          >
            Sonnen-Kalibrierung
          </button>
          <a
            className="chip-toggle"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Öffnet Google Street View exakt in Richtung der Mondsichel"
          >
            Street View ({Math.round(liveGeom.moon.azimuth)}°)
          </a>
        </div>
      </div>

      <div className="sky-scrubber-bar">
        <div className="sky-scrubber-meta">
          <span className="mono-num">
            {formatLocalTime(liveGeom.time, location.lon)}
          </span>
          <span className="sky-scrubber-offset mono-num">
            {offsetMin === 0
              ? 'Sonnenuntergang'
              : offsetMin < 0
                ? `${Math.abs(offsetMin)} min vor Sonnenuntergang`
                : `+${offsetMin} min nach Sonnenuntergang`}
          </span>
          <span className="mono-num">
            Mond: {azimuthToCompassDe(liveGeom.moon.azimuth)} {liveGeom.moon.azimuth.toFixed(1)}° · Höhe{' '}
            {liveGeom.moon.apparentAltitude.toFixed(1)}°
          </span>
        </div>

        <div className="sky-scrubber-controls">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? 'Pause' : 'Abspielen'}
          </button>
          <button
            type="button"
            className="chip-toggle"
            onClick={() => {
              setIsPlaying(false);
              setOffsetMin(-15);
            }}
          >
            Vor SU (-15m)
          </button>
          <button
            type="button"
            className="chip-toggle"
            onClick={() => {
              setIsPlaying(false);
              setOffsetMin(0);
            }}
          >
            SU
          </button>
          <button
            type="button"
            className="chip-toggle"
            onClick={() => {
              setIsPlaying(false);
              setOffsetMin(clamp(bestOffsetMin, minOffset, maxOffset));
            }}
          >
            Best Time
          </button>

          <input
            type="range"
            className="sky-range"
            min={minOffset}
            max={maxOffset}
            step={1}
            value={offsetMin}
            aria-label="Zeitpunkt am Horizont in Minuten relativ zum Sonnenuntergang"
            onChange={(e) => {
              setIsPlaying(false);
              setOffsetMin(Number(e.target.value));
            }}
          />
        </div>
      </div>
    </div>
  );
}
