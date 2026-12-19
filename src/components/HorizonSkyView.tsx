import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import * as Astronomy from 'astronomy-engine';
import {
  AtmosphericConditions,
  ObserverLocation,
  SightingAnalysis,
} from '../core/types';
import { computeCelestialGeometry } from '../core/ephemeris';
import { evaluateInstantCriteria } from '../core/criteria';
import { azimuthToCompassDe, formatLocalTime } from '../core/guide';

interface HorizonSkyViewProps {
  analysis: SightingAnalysis;
  location: ObserverLocation;
  atmosphere?: AtmosphericConditions;
  redLightMode: boolean;
  isVisible: boolean;
  cesiumViewer: Cesium.Viewer | null;
  horizonCenterAzDeg: number;
  onScrubTimeChange: (time: Date | null) => void;
  onBackToGlobe: () => void;
}

const DEG2RAD = Math.PI / 180;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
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
  redLightMode,
  isVisible,
  cesiumViewer,
  horizonCenterAzDeg,
  onScrubTimeChange,
  onBackToGlobe,
}: HorizonSkyViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { ephemeris, nearbyPlanets, trajectory } = analysis;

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

  // Default to exact sunset/sunrise (0 min) so Cesium's real Sun sits right on the horizon
  const [offsetMin, setOffsetMin] = useState<number>(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showBinoculars, setShowBinoculars] = useState(true);
  const [showCalibration, setShowCalibration] = useState(true);
  const [showCriteriaHud, setShowCriteriaHud] = useState(true);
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

  // Push live scrubbed time straight into Cesium so the real 3D Sun sets live into the horizon!
  useEffect(() => {
    if (isVisible && liveGeom) {
      onScrubTimeChange(liveGeom.time);
    } else if (!isVisible) {
      onScrubTimeChange(null);
    }
  }, [isVisible, liveGeom, onScrubTimeChange]);

  // Live instant criteria evaluation at the exact scrubbed minute
  const instantCriteria = useMemo(
    () => (liveGeom ? evaluateInstantCriteria(liveGeom, ephemeris) : null),
    [liveGeom, ephemeris],
  );

  // Keep latest render parameters in a ref so Cesium's 60fps postRender draws with zero React lag
  const drawStateRef = useRef({
    liveGeom,
    instantCriteria,
    ephemeris,
    nearbyPlanets,
    trajectory,
    showGrid,
    showBinoculars,
    showCalibration,
    showCriteriaHud,
    redLightMode,
    horizonCenterAzDeg,
  });
  drawStateRef.current = {
    liveGeom,
    instantCriteria,
    ephemeris,
    nearbyPlanets,
    trajectory,
    showGrid,
    showBinoculars,
    showCalibration,
    showCriteriaHud,
    redLightMode,
    horizonCenterAzDeg,
  };

  const renderHudFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const {
      liveGeom: geom,
      instantCriteria: criteriaHud,
      ephemeris: eph,
      nearbyPlanets: planets,
      trajectory: traj,
      showGrid: gridOn,
      showBinoculars: binoOn,
      showCalibration: calOn,
      showCriteriaHud: criteriaOn,
      redLightMode: redLight,
      horizonCenterAzDeg: centerAz,
    } = drawStateRef.current;

    if (!canvas || !geom || !eph.sunsetOrSunrise) return;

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

    if (cesiumViewer && !cesiumViewer.isDestroyed()) {
      const proj = makeCesiumProjector(cesiumViewer);
      project = proj.project;
      pxPerDeg = proj.pxPerDeg;
    } else {
      // Fallback 2D projection if WebGL failed
      const fovAzDeg = 60;
      pxPerDeg = w / fovAzDeg;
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

    // Subtle twilight horizon glow only once the Sun has dipped below the horizon (keeps daytime sea/land crisp!)
    if (sunPt && geom.sun.altitude < -1.5 && geom.sun.altitude >= -14) {
      const duskStrength = clamp(1 - Math.abs(geom.sun.altitude + 4.5) / 10, 0, 1) * 0.24;
      if (duskStrength > 0.02) {
        ctx.save();
        // Clip twilight glow cleanly above the horizon line so terrain/sea stays crisp
        const horizonClipY = Math.max(0, sunPt.y - geom.sun.altitude * pxPerDeg);
        ctx.beginPath();
        ctx.rect(0, 0, w, horizonClipY + 12);
        ctx.clip();
        const glowR = Math.max(w * 0.34, 220);
        const grad = ctx.createRadialGradient(sunPt.x, horizonClipY, 6, sunPt.x, horizonClipY, glowR);
        if (redLight) {
          grad.addColorStop(0, `rgba(255, 80, 60, ${duskStrength})`);
          grad.addColorStop(1, 'rgba(255, 80, 60, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 155, 75, ${duskStrength})`);
          grad.addColorStop(0.5, `rgba(195, 92, 48, ${duskStrength * 0.38})`);
          grad.addColorStop(1, 'rgba(195, 92, 48, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, horizonClipY + 12);
        ctx.restore();
      }
    }

    // 1. Optional 5° Alt-Az coordinate grid projected onto live Cesium 3D sky
    if (gridOn) {
      ctx.save();
      const azMin = Math.floor((centerAz - 65) / 5) * 5;
      const azMax = Math.ceil((centerAz + 65) / 5) * 5;

      // Altitude curves (0° horizon highlighted + every 5° up to 30°)
      for (let alt = 0; alt <= 30; alt += 5) {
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
        for (let alt = 0; alt <= 30; alt += 3) {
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
            ctx.font = '600 12px "Space Grotesk", sans-serif';
            ctx.fillStyle = redLight ? '#ff9988' : '#f2b749';
            ctx.fillText(azimuthToCompassDe(normAz), hp.x - 10, hp.y + 32);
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
        if (sample.offsetFromSunEventMin % 15 !== 0) continue;
        if (sample.moon.altitude < -2.5) continue;
        const sp = project(sample.moon.azimuth, sample.moon.altitude);
        if (!sp) continue;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        const label =
          sample.offsetFromSunEventMin === 0
            ? 'SU'
            : `${sample.offsetFromSunEventMin > 0 ? '+' : ''}${sample.offsetFromSunEventMin}m`;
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
      ctx.font = '600 12px "Space Grotesk", sans-serif';
      ctx.fillStyle = redLight ? '#ffb4a6' : '#eef5ff';
      ctx.fillText(planet.nameDe, pp.x + 9, pp.y + 4);
      ctx.restore();
    }

    // 4. Sun marker (only once Cesium's real Sun has dropped fully below the horizon)
    if (sunPt && geom.sun.altitude < -1.8) {
      ctx.save();
      ctx.strokeStyle = redLight ? 'rgba(255, 120, 100, 0.75)' : 'rgba(255, 206, 115, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sunPt.x, sunPt.y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLight ? '#ffa899' : '#ffd88a';
      ctx.fillText(`Sonne (${geom.sun.altitude.toFixed(1)}°)`, sunPt.x + 11, sunPt.y + 4);
      ctx.restore();
    }

    // 5. Solar Calibration Vector (from Cesium's real Sun -> Moon!)
    if (calOn && sunPt && moonPt) {
      ctx.save();
      ctx.strokeStyle = redLight
        ? 'rgba(255, 160, 140, 0.68)'
        : 'rgba(130, 218, 255, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sunPt.x, sunPt.y);
      ctx.lineTo(moonPt.x, moonPt.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const midX = (sunPt.x + moonPt.x) / 2;
      const midY = (sunPt.y + moonPt.y) / 2 - 10;
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = redLight ? '#ffb3a6' : '#b2e4ff';
      ctx.fillText(
        `ΔAz ${geom.dazSigned >= 0 ? '+' : ''}${geom.dazSigned.toFixed(1)}° · ΔH ${geom.arcv >= 0 ? '+' : ''}${geom.arcv.toFixed(1)}°`,
        midX + 10,
        midY,
      );
      ctx.restore();
    }

    // 6. 5° Binoculars (10x50) FOV Circle & Crisp Bright-Limb Lunar Crescent
    if (moonPt) {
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
          '10×50 Fernglas (5°)',
          moonPt.x + binoRadiusPx + 8,
          moonPt.y - binoRadiusPx + 14,
        );
        ctx.restore();
      }

      if (geom.moon.altitude > -2) {
        const visualMoonR = Math.max(8, 0.34 * pxPerDeg);
        drawCrescent(
          ctx,
          moonPt.x,
          moonPt.y,
          visualMoonR,
          geom.illuminationFraction,
          geom.brightLimbAngleRad,
          redLight,
        );
      }

      // 6b. Compact Live Criteria Comparison HUD floating directly above the Moon
      if (criteriaOn && criteriaHud) {
        const binoOffset = binoOn ? 2.5 * pxPerDeg + 12 : 24;
        const boxW = isCompact ? Math.min(224, w - 112) : 268;
        const rowH = isCompact ? 15 : 17;
        const headerH = isCompact ? 20 : 22;
        const padX = isCompact ? 8 : 10;
        const padY = isCompact ? 6 : 8;
        const boxH = padY * 2 + headerH + criteriaHud.rows.length * rowH + 4;
        const topSafeY = isCompact ? 56 : 68;
        const rightSafeX = isCompact ? 104 : 148;
        const bottomSafeY = isCompact ? 112 : 96;

        // Position centered above Moon, clamped safely inside canvas avoiding top HUD & optics loupe
        let boxX = moonPt.x - boxW / 2;
        let boxY = moonPt.y - binoOffset - boxH;
        boxX = clamp(boxX, 10, Math.max(10, w - boxW - rightSafeX));
        boxY = clamp(boxY, topSafeY, Math.max(topSafeY, h - boxH - bottomSafeY));

        ctx.save();

        // Subtle leader line connecting box bottom to Moon / binoculars top
        const anchorY = boxY + boxH;
        const targetY = moonPt.y - (binoOn ? 2.5 * pxPerDeg : 12);
        if (targetY > anchorY + 2 && targetY - anchorY < 160) {
          ctx.strokeStyle = redLight
            ? 'rgba(255, 110, 90, 0.45)'
            : 'rgba(186, 206, 236, 0.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(clamp(moonPt.x, boxX + 16, boxX + boxW - 16), anchorY);
          ctx.lineTo(moonPt.x, targetY);
          ctx.stroke();
        }

        // Translucent observatory glass card
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 8);
        ctx.fillStyle = redLight ? 'rgba(18, 4, 4, 0.88)' : 'rgba(7, 12, 24, 0.84)';
        ctx.fill();
        ctx.strokeStyle = redLight
          ? 'rgba(255, 100, 82, 0.42)'
          : 'rgba(186, 206, 236, 0.32)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Live sky status / blocker headline
        ctx.font = isCompact
          ? '600 10px "Space Grotesk", sans-serif'
          : '600 11px "Space Grotesk", sans-serif';
        ctx.fillStyle = redLight ? '#ffb3a6' : criteriaHud.headlineColorHex;
        ctx.textAlign = 'left';
        ctx.fillText(criteriaHud.headlineDe, boxX + padX, boxY + padY + 11);

        // Thin divider
        const divY = boxY + padY + headerH - 2;
        ctx.strokeStyle = redLight
          ? 'rgba(255, 100, 82, 0.2)'
          : 'rgba(186, 206, 236, 0.16)';
        ctx.beginPath();
        ctx.moveTo(boxX + padX, divY);
        ctx.lineTo(boxX + boxW - padX, divY);
        ctx.stroke();

        // Compact 4-criteria summary rows
        criteriaHud.rows.forEach((row, idx) => {
          const ry = divY + (isCompact ? 12 : 14) + idx * rowH;

          // Color swatch bar (3x9 px)
          ctx.fillStyle = redLight ? '#ff7c68' : row.colorHex;
          ctx.fillRect(boxX + padX, ry - 8, 3, 9);

          // Criterion name
          ctx.font = isCompact
            ? '500 10px "Space Grotesk", sans-serif'
            : '500 11px "Space Grotesk", sans-serif';
          ctx.fillStyle = redLight ? '#ffb3a6' : '#eef3fa';
          ctx.textAlign = 'left';
          ctx.fillText(row.name, boxX + padX + 7, ry);

          // Compact status (abbreviate slightly on narrow mobile screens)
          ctx.font = isCompact
            ? '400 9.5px "Space Grotesk", sans-serif'
            : '400 10.5px "Space Grotesk", sans-serif';
          ctx.fillStyle = redLight ? '#d88578' : '#b8c8df';
          const statusLabel = isCompact
            ? row.statusDe.replace('Nur Fernglas/Teleskop', 'Nur Fernglas').replace('Erfüllt (≥8° / ≥5°)', 'Erfüllt')
            : row.statusDe;
          ctx.fillText(statusLabel, boxX + padX + (isCompact ? 48 : 58), ry);

          // Live score / threshold on right in tabular mono
          ctx.font = isCompact
            ? '400 9.5px "IBM Plex Mono", monospace'
            : '400 10.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = redLight ? '#ffa899' : '#9eb0c9';
          ctx.textAlign = 'right';
          ctx.fillText(row.valueText, boxX + boxW - padX, ry);
        });

        ctx.restore();
      }
    }

    // 7. Optics Loupe (top-right magnified crescent inset showing true horn tilt)
    const loupeR = isCompact ? 30 : 52;
    const loupeX = w - loupeR - (isCompact ? 12 : 20);
    const loupeY = isCompact ? 56 + loupeR : loupeR + 18;
    ctx.save();
    ctx.beginPath();
    ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    ctx.fillStyle = redLight ? 'rgba(18, 4, 4, 0.86)' : 'rgba(6, 11, 22, 0.82)';
    ctx.fill();
    ctx.strokeStyle = redLight ? 'rgba(255, 110, 90, 0.5)' : 'rgba(210, 226, 248, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawCrescent(
      ctx,
      loupeX,
      loupeY,
      isCompact ? 17 : 29,
      geom.illuminationFraction,
      geom.brightLimbAngleRad,
      redLight,
    );

    ctx.font = isCompact
      ? '10px "IBM Plex Mono", monospace'
      : '11px "IBM Plex Mono", monospace';
    ctx.fillStyle = redLight ? '#ffb4a6' : '#e6eefb';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${(geom.illuminationFraction * 100).toFixed(2)} %`,
      loupeX,
      loupeY + loupeR + 14,
    );
    ctx.fillText(
      `W' ${geom.crescentWidthArcmin.toFixed(2)}'`,
      loupeX,
      loupeY + loupeR + 26,
    );
    ctx.restore();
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
    showGrid,
    showBinoculars,
    showCalibration,
    showCriteriaHud,
    redLightMode,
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
        aria-label="Astronomisches Horizont-Overlay über der 3D-Ansicht mit Sonne, Mondsichel, Bahnkurve und Planeten"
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
          <button
            type="button"
            className={`chip-toggle ${showCriteriaHud ? 'is-active' : ''}`}
            onClick={() => setShowCriteriaHud((v) => !v)}
            title="Live-Kriterien-Vergleich direkt über dem Mond ein-/ausblenden"
          >
            Kriterien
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
